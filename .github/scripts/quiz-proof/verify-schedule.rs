use std::{
    collections::{BTreeMap, BTreeSet},
    env, fs,
};
fn main() {
    let args: Vec<_> = env::args().collect();
    let body = fs::read_to_string(&args[1]).unwrap();
    let cases: BTreeMap<_, _> = body
        .lines()
        .skip(1)
        .map(|line| {
            let mut fields = line.splitn(3, ' ');
            let id = fields.next().unwrap();
            let transcript = fields.nth(1).unwrap().trim_matches('"').replace("\\n", ",");
            (id, transcript)
        })
        .collect();
    let run = fs::read_to_string(&args[2]).unwrap();
    let mut seen = BTreeSet::new();
    println!("case\tconfigured_shared_parallelism\texit\tcomparison\texpected\tobserved");
    for row in run.lines() {
        let fields: Vec<_> = row.split('\t').collect();
        let &[case, n, status, actual] = fields.as_slice() else {
            panic!("bad row {row}")
        };
        assert!(matches!(
            case,
            "lab-0" | "lab-4" | "lab-5" | "lab-6" | "lab-7"
        ));
        assert!(matches!(n, "1" | "2" | "4" | "8"));
        assert!(seen.insert((case, n)));
        assert_eq!(status, "0");
        let expected = cases[case].as_str();
        let lines: Vec<_> = expected.split(',').collect();
        let mut result = "EXACT";
        if actual != expected {
            let alt = match (case, lines.as_slice()) {
                ("lab-6", [a, b]) => actual == format!("{b},{a}"),
                ("lab-7", [a, b, c]) => {
                    actual == format!("{a},{c},{b}") || actual == format!("{b},{a},{c}")
                }
                _ => false,
            };
            assert!(alt, "unexpected transcript {row}");
            result = "VALID_ORDER";
        }
        println!("{case}\t{n}\t{status}\t{result}\t{expected}\t{actual}");
    }
    assert_eq!(seen.len(), 20);
}
