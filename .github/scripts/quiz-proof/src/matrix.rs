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
            Some("actors") if src.starts_with("define serial actor") => {
                &["llvm-hosted", "cranelift-hosted", "cil", "truffle"]
            }
            Some("actors") => &[],
            Some("hosted") => &["llvm-hosted"],
            Some("nominal") => &["cranelift-hosted"],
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
