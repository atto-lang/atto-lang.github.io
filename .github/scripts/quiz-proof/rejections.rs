// Compile every negative case alongside a valid control to exclude broken tools.
use std::{env, fs, path::Path, process::Command};
fn main() {
    let args: Vec<_> = env::args().collect();
    let tool = Path::new(&args[1]);
    let dir = Path::new(&args[3]);
    fs::create_dir(dir).unwrap();
    let counter = fs::read_to_string(Path::new(&args[2]).join("lab-0/input.atto")).unwrap();
    let loan="define class Cell as\n pub let int value = 0;\nend\nfnc change(Cell cell): void {\n cell.value = 42;\n return;\n}\npub fnc main(): int {\n let mut Cell item = new Cell();\n change(borrow! item);\n return item.value;\n}\n";
    let kind = args[4].as_str();
    for (case, source, rs, native) in [
        ("valid-counter", counter.clone(), "", ""),
        (
            "exclusive",
            loan.replace("change(Cell", "change(mut Cell")
                .replace("borrow! item", "borrow! mut item"),
            "",
            "",
        ),
        (
            "read-only",
            loan.to_string(),
            "E_BORROW: shared borrow",
            "E_BORROW: a readonly loan",
        ),
        (
            "type",
            counter.replace("a.send(7)", "a.send(true)"),
            "E_TYPE: ActorRef.send mailbox value",
            "type mismatch: expected Int, found Bool",
        ),
        (
            "undeclared",
            counter.replace("state.read, state.write", "state.read"),
            "E_EFFECT: critical-write",
            "critical state loan lacks the declared effect",
        ),
        (
            "wrong-guard",
            counter.replace("critical-write", "critical-read"),
            "E_STATE_BORROW: critical-read",
            "state write requires an exclusive critical-write loan",
        ),
        (
            "unknown-field",
            counter.replace("s.total + amount", "s.price + amount"),
            "has no field 'price'",
            "unknown actor state field",
        ),
    ] {
        let wd = dir.join(case);
        fs::create_dir(&wd).unwrap();
        fs::write(wd.join("input.atto"), source).unwrap();
        if kind == "fixtures" {
            continue;
        }
        let flags: &[&str] = match kind {
            "rs" => &["--single-source", "input.atto", "-o", "guest.wasm"],
            "llvm" => &["--emit-nominal-llvm-v1", "input.atto", "-o", "guest.ll"],
            "cranelift" => &["emit-hosted-nominal-object-v1", "input.atto"],
            _ => panic!("unknown compiler"),
        };
        let result = Command::new(tool.canonicalize().unwrap())
            .args(flags)
            .current_dir(&wd)
            .output()
            .unwrap();
        let reason = if kind == "rs" { rs } else { native };
        let diagnostic = String::from_utf8(result.stderr).unwrap();
        let emitted = if kind == "cranelift" {
            !result.stdout.is_empty()
        } else {
            wd.join(if kind == "rs" {
                "guest.wasm"
            } else {
                "guest.ll"
            })
            .exists()
        };
        if reason.is_empty() {
            assert!(
                result.status.success() && emitted,
                "{kind} {case}: {diagnostic}"
            );
        } else {
            assert!(
                result.status.code() == Some(1)
                    && !emitted
                    && result.stdout.is_empty()
                    && diagnostic.contains(reason),
                "{kind} {case}: {:?} {diagnostic}",
                result.status
            );
        }
        println!(
            "{kind}\t{case}\t{}\t{}",
            result.status.code().unwrap(),
            diagnostic.lines().next().unwrap_or("compiled")
        );
    }
}
