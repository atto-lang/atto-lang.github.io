use serde_json::Value;
use std::{
    env, fs,
    path::Path,
    process::{Command, Stdio},
};
pub fn run(dir: &Path, data: &Value, labs: Vec<&str>) {
    let root = env::var_os("QUIZ_SOURCES")
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| env::current_dir().unwrap().parent().unwrap().to_owned())
        .canonicalize()
        .unwrap();
    let d = dir.canonicalize().unwrap();
    let profile = env::args().nth(2);
    let tools = env::var("QUIZ_TOOLS").unwrap_or_else(|_| d.display().to_string());
    let check_existing = matches!(profile.as_deref(), Some("carriers" | "net-native"));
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
    let receipt = &data["receipt"];
    tests.push((
        "receipt".to_string(),
        receipt[0].as_str().unwrap(),
        receipt[1].as_str().unwrap(),
        false,
    ));
    for (name, src, expected, scalar) in tests {
        let work = d.join(&name);
        if check_existing {
            assert_eq!(
                fs::read_to_string(work.join("input.atto")).unwrap(),
                src,
                "{name} changed"
            );
        } else {
            fs::create_dir(&work).unwrap();
            fs::write(work.join("input.atto"), src).unwrap();
        }
        let profiles: &[&str] = match profile.as_deref() {
            Some("export") => &[],
            Some("forge-hosted") => &["forge-hosted"],
            Some("net-native") => &["net-native"],
            Some("carriers") if src.starts_with("define serial actor") => &[
                "llvm-1",
                "llvm-2",
                "llvm-4",
                "llvm-8",
                "cranelift-1",
                "cranelift-2",
                "cranelift-4",
                "cranelift-8",
            ],
            Some("carriers") => &[],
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
            let actual = observed.strip_suffix('\n').unwrap_or(&observed);
            let exact = out.status.success() && actual == expected;
            let valid = out.status.success() && valid_trace(&name, expected, actual);
            if !valid {
                eprintln!(
                    "{name} {compiler} failed: {}",
                    String::from_utf8_lossy(&out.stderr)
                );
                fails += 1
            }
            println!(
                "{name}\t{compiler}\t{}\t{:?}\t{:?}\t{:?}",
                if exact {
                    "PASS"
                } else if valid {
                    "VALID_ORDER"
                } else {
                    "FAIL"
                },
                out.status.code(),
                expected,
                actual
            );
        }
    }
    assert!(
        Command::new("node")
            .arg(concat!(env!("CARGO_MANIFEST_DIR"), "/verify-inputs.mjs"))
            .arg(&d)
            .status()
            .unwrap()
            .success(),
        "quiz source drift"
    );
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

#[test]
fn validate_execution_and_carrier_observations() {
    use std::collections::{HashMap, HashSet};
    let cases: HashMap<_, _> = include_str!("../browser.txt")
        .lines()
        .skip(1)
        .map(|row| {
            let mut f = row.splitn(3, ' ');
            (f.next().unwrap(), f.nth(1).unwrap())
        })
        .collect();
    let mut seen = HashSet::new();
    for row in include_str!("../execution.tsv").lines().skip(1) {
        let f: Vec<_> = row.split('\t').collect();
        let &[case, profile, threads, status, comparison, expected, actual] = f.as_slice() else {
            panic!("{row}")
        };
        assert!(seen.insert((case, profile, threads)), "duplicate {row}");
        assert_eq!(cases[case], expected);
        if threads == "-" {
            assert!(matches!(
                profile,
                "java-class" | "java-native" | "net-native" | "forge-hosted"
            ));
        } else {
            assert!(matches!(threads, "1" | "2" | "4" | "8"));
            assert!(matches!(
                profile,
                "java-class" | "java-native" | "llvm" | "cranelift"
            ));
            assert!(matches!(
                case,
                "lab-0" | "lab-4" | "lab-5" | "lab-6" | "lab-7"
            ));
        }
        let decode = |s| serde_json::from_str::<String>(s).unwrap();
        let target = decode(expected);
        if profile.starts_with("java-") && case.starts_with("bill-") {
            assert_eq!(status, target);
        } else {
            assert_eq!(status, "0", "{row}");
        }
        assert!(valid_trace(case, &target, &decode(actual)), "{row}");
        assert_eq!(
            comparison,
            if expected == actual {
                "EXACT"
            } else {
                "VALID_ORDER"
            },
            "{row}"
        );
    }
    assert_eq!(seen.len(), 18 * 4 + 5 * 4 * 4);
}
