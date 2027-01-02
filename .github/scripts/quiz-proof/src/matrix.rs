use serde_json::Value;
use std::{
    env, fs,
    path::Path,
    process::{Command, Stdio},
};
pub fn run(dir: &Path, data: &Value, labs: Vec<&str>) {
    let root = env::current_dir().unwrap().parent().unwrap().to_owned();
    let d = dir.canonicalize().unwrap();
    let tools = env::var("QUIZ_TOOLS")
        .expect("set QUIZ_TOOLS to the directory with the Java and Forge builds");
    let mut fails = 0;
    let mut tests = vec![];
    let values = ["32", "40", "20", "50"];
    let calculations = data["calculations"].as_array().unwrap();
    assert_eq!(calculations.len(), values.len());
    for (i, c) in calculations.iter().enumerate() {
        tests.push((format!("bill-{i}"), c[1].as_str().unwrap(), values[i], true));
    }
    let printed = [
        "7\n8\n9", "empty", "6", "0", "3", "2\n7", "6\n1", "4\n9\n5", "0", "42",
    ];
    assert_eq!(labs.len(), printed.len());
    for (i, s) in labs.iter().enumerate() {
        tests.push((format!("lab-{i}"), *s, printed[i], false));
    }
    for (i, r) in data["repairs"].as_array().unwrap().iter().enumerate() {
        tests.push((
            format!("repair-{i}"),
            r[0].as_str().unwrap(),
            r[1].as_str().unwrap(),
            false,
        ));
    }
    tests.push(("receipt".to_string(),"fnc receipt(int items): int { return items * 6 + 2; }\n\npub fnc main(): int {\n  stdio.println(receipt(1));\n  stdio.println(receipt(5));\n  stdio.println(receipt(8));\n  stdio.println(receipt(2));\n  return 0;\n}","8\n32\n50\n14",false));
    for (name, src, expected, scalar) in tests {
        let work = d.join(&name);
        fs::create_dir(&work).unwrap();
        fs::write(work.join("input.atto"), src).unwrap();
        let profiles: &[&str] = match env::args().nth(2).as_deref() {
            Some("changed") if src.starts_with("define serial actor") => &[
                "rs",
                "wasm",
                "cranelift",
                "llvm",
                "net",
                "java",
                "forge",
                "llvm-hosted",
                "cil",
                "truffle",
            ],
            Some("changed") => &[],
            Some("java-main") => &["java-main"],
            Some("net-nominal") => &["net-nominal"],
            Some("graphs") => &["cranelift-graph", "llvm-graph"],
            Some("hosted") => &["llvm-hosted"],
            Some("cil") => &["cil"],
            Some("truffle") => &["truffle"],
            None => &["rs", "wasm", "cranelift", "llvm", "net", "java", "forge"],
            Some(profile) => panic!("unknown execution profile {profile}"),
        };
        for &compiler in profiles {
            let mut cmd = Command::new("bash");
            cmd.arg(concat!(env!("CARGO_MANIFEST_DIR"), "/guest.sh"))
                .arg(compiler)
                .arg(&root)
                .arg(&tools)
                .arg(if scalar { "return" } else { "stdout" })
                .current_dir(&work)
                .stdin(Stdio::null());
            let out = cmd.output().unwrap();
            fs::write(work.join(format!("{compiler}.err")), &out.stderr).unwrap();
            fs::write(work.join(format!("{compiler}.out")), &out.stdout).unwrap();
            let observed = String::from_utf8_lossy(&out.stdout);
            let passed = out.status.success() && observed.trim_end() == expected;
            if !passed && out.status.success() && valid_trace(&name, expected, observed.trim_end())
            {
                eprintln!("{name} {compiler}: valid actor order, exact transcript differs");
            }
            if !passed {
                fails += 1
            }
            println!(
                "{name}\t{compiler}\t{}\t{:?}\t{:?}\t{:?}",
                if passed { "PASS" } else { "FAIL" },
                out.status.code(),
                expected,
                observed.trim_end()
            );
        }
    }
    if fails > 0 {
        eprintln!("{fails} guest results unverified");
        std::process::exit(1);
    }
}

// Preserve strict transcript comparisons. Only these two programs have
// independent printers, and each value identifies its sender unambiguously.
fn valid_trace(name: &str, expected: &str, actual: &str) -> bool {
    actual == expected
        || matches!(
            (name, expected, actual),
            ("lab-6", "6\n1", "1\n6") | ("lab-7", "4\n9\n5", "4\n5\n9" | "9\n4\n5")
        )
}

#[test]
fn serial_order_and_message_counts_are_required() {
    for sequence in ["4\n9\n5", "4\n5\n9", "9\n4\n5"] {
        assert!(valid_trace("lab-7", "4\n9\n5", sequence));
    }
    for sequence in ["5\n4\n9", "4\n5", "4\n9\n9\n5", "4\n9\n10"] {
        assert!(!valid_trace("lab-7", "4\n9\n5", sequence));
    }
    assert!(valid_trace("lab-6", "6\n1", "1\n6"));
    assert!(!valid_trace("lab-0", "7\n8\n9", "8\n7\n9"));
}

#[test]
fn hosted_observations_cover_each_browser_case() {
    use std::collections::{HashMap, HashSet};
    let browser: HashMap<_, _> = include_str!("../browser.txt")
        .lines()
        .skip(1)
        .map(|line| {
            let mut fields = line.splitn(3, ' ');
            let name = fields.next().unwrap();
            fields.next().unwrap();
            (name, fields.next().unwrap())
        })
        .collect();
    assert_eq!(browser.len(), 18);
    let mut seen = HashSet::new();
    for row in include_str!("../hosted.tsv").lines().skip(1) {
        let fields: Vec<_> = row.split('\t').collect();
        let &[case, profile, exact, status, expected, observed] = fields.as_slice() else {
            panic!("invalid observation {row}");
        };
        assert!(matches!(
            profile,
            "cranelift-graph" | "llvm-graph" | "java-main" | "net-nominal"
        ));
        assert!(seen.insert((case, profile)));
        assert_eq!(browser[case], expected);
        assert_eq!(status, "0", "{row}");
        assert_eq!(exact, if expected == observed { "PASS" } else { "FAIL" });
        let decode = |s| serde_json::from_str::<String>(s).unwrap();
        assert!(
            valid_trace(case, &decode(expected), &decode(observed)),
            "{row}"
        );
    }
    assert_eq!(seen.len(), browser.len() * 4);
}
