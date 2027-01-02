// Put each generated nominal program into a distinct namespace, then link
// one NativeAOT image. Start a fresh process for every test case.
use std::{env, fs, path::Path};
fn main() {
    let args: Vec<_> = env::args().collect();
    let (input, out) = (Path::new(&args[1]), Path::new(&args[2]));
    fs::create_dir(out).unwrap();
    let mut dispatch = String::from("long value = args.Single() switch {\n");
    for (i, line) in include_str!("browser.txt").lines().skip(1).enumerate() {
        let name = line.split_whitespace().next().unwrap();
        let dir = input.join(name).join("guest.net");
        let source = fs::read_to_string(dir.join("Program.g.cs")).unwrap();
        let ns = format!("Oreslang.Guest{i}");
        assert_eq!(source.matches("namespace Oreslang.Generated;").count(), 1);
        fs::write(
            out.join(format!("Guest{i}.cs")),
            source.replace("namespace Oreslang.Generated;", &format!("namespace {ns};")),
        )
        .unwrap();
        let wait = if source.contains("public static async Task<long> RunAsync()") {
            "await "
        } else {
            ""
        };
        let method = if wait.is_empty() { "Run" } else { "RunAsync" };
        dispatch += &format!("    \"{name}\" => {wait}{ns}.NominalProgram.{method}(),\n");
        if i == 0 {
            for lib in ["Ores.Net.Runtime.dll", "Ores.Net.Runtime.Http.dll"] {
                fs::copy(dir.join(lib), out.join(lib)).unwrap();
            }
        }
    }
    dispatch+="_ => throw new ArgumentException()\n};\nif (args[0].StartsWith(\"bill-\", StringComparison.Ordinal)) { Console.WriteLine(value); return 0; }\nreturn checked((int)value);\n";
    fs::write(out.join("Main.cs"), dispatch).unwrap();
    fs::write(out.join("Quiz.csproj"),r#"<Project Sdk="Microsoft.NET.Sdk">
<PropertyGroup>
  <OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework>
  <ImplicitUsings>enable</ImplicitUsings><AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  <PublishAot>true</PublishAot><InvariantGlobalization>true</InvariantGlobalization>
</PropertyGroup>
<ItemGroup>
  <Reference Include="Ores.Net.Runtime"><HintPath>Ores.Net.Runtime.dll</HintPath></Reference>
  <Reference Include="Ores.Net.Runtime.Http"><HintPath>Ores.Net.Runtime.Http.dll</HintPath></Reference>
</ItemGroup>
</Project>
"#).unwrap();
}
