
// A separate, unscored practice set. Every program prints its answer.
(() => {
  const print = expression => "stdio.println(" + expression + ");";
  const body = lines => program(lines.split("\n").join("\n  "));
  const calls = (fn, expressions) => fn + "\n\n" + program(expressions.map(print).join("\n  "));
  const task = lines => body(lines).replace("pub fnc main", "pub suspends fnc main");
  const groups = {
    "Values and expressions": [
      ["Count seats", "How many seats are still available after the reservations?",
        body(`val rows = 8;
val seats_per_row = 6;
val reserved = 17;
stdio.println(rows * seats_per_row - reserved);`), "31",
        "Eight rows hold 48 people. The 17 reservations apply to the whole room, leaving 31 seats.",
        "Reserve the whole front row as well. Where would you subtract those six seats?"],
      ["Keep a snapshot", "A warehouse records its starting stock. Which two quantities does the report print?",
        body(`let stock = 12;
val opening = stock;
set stock <- stock - 5;
stdio.println(opening);
stdio.println(stock);`), "12\n7",
        "The first assignment saves the integer 12. Changing stock later leaves that saved value alone.",
        "After the sale, return two items to stock. Which line of output changes?"],
      ["Pack full boxes", "A box holds six jars. Predict the number of full boxes, then the number of loose jars.",
        body(`val jars = 23;
val boxes = Integer.div_trunc(jars, 6);
stdio.println(boxes);
stdio.println(jars - boxes * 6);`), "3\n5",
        "Integer division keeps the three whole boxes. They account for 18 jars, leaving five loose.",
        "Change 23 to 24 and check the remainder when every jar fits."],
      ["Share a refund", "A refund of 17 cents is recorded as a negative adjustment. How much goes to each of four accounts, and what adjustment remains?",
        body(`val change = -17;
val share = Integer.div_trunc(change, 4);
stdio.println(share);
stdio.println(change - 4 * share);`), "-4\n-1",
        "Truncating toward zero gives −4. The four shares total −16, leaving −1 cent to allocate.",
        "Try a refund of three cents. Does any account get a whole cent in this split?"],
      ["Capture a rate", "A price calculator is created before a block sets its own rate. Which rate does each line use?",
        body(`val rate = 3;
val cost = |n| : int -> n * rate;
block {
  val rate = 5;
  stdio.println(cost(4));
  stdio.println(rate * 4);
}`), "12\n20",
        "The function remembers the rate of 3 from where it was defined. The expression in the block uses the local rate of 5.",
        "Move the function definition inside the block, below the new rate. Run the two calculations again."],
      ["Apply a spending cap", "A shopper offers a coupon worth more than the order. What discount does this code apply?",
        body(`val price = 14;
val coupon = 20;
val discount = coupon < price ? coupon : price;
stdio.println(discount);`), "14",
        "The comparison is false. The expression takes its second alternative, the price, so the discount cannot exceed the order.",
        "Set the coupon to 8. Which side of the expression now provides the result?"]
    ],
    "Decisions": [
      ["Test a boundary", "The policy promises free delivery on orders of 50 or more. What fee does the current code print for 50?",
        body(`val order = 50;
if order > 50 do
  stdio.println(0);
else
  stdio.println(6);
fi`), "6",
        "The comparison excludes an order of exactly 50. That order reaches the branch that charges 6.",
        "Repair the comparison so 50 qualifies. Then test 49 to check that it still pays the fee."],
      ["Choose a warning", "The temperature exceeds both limits. Which warning appears?",
        body(`val temperature = 32;
if temperature >= 30 do
  stdio.println("hot");
elif temperature >= 20 do
  stdio.println("warm");
else
  stdio.println("cool");
fi`), "hot",
        "An if and elif chain takes the first matching branch. The test for warm is skipped after the hot branch runs.",
        "Swap the first two tests and their labels. Which warning now hides the other?"],
      ["Check both requirements", "A parcel fits the weight limit. The locker has no free slots. Which message appears?",
        body(`val weight = 4;
val slots = 0;
if And(weight <= 5, slots > 0) do
  stdio.println("locker");
else
  stdio.println("desk");
fi`), "desk",
        "And requires both conditions. The locker has no space, so the parcel goes to the desk.",
        "Make one slot available, then test parcels weighing exactly 5 and 6."],
      ["Choose an alternative", "A rider can travel with a pass or a paid ticket. What does the gate print?",
        body(`val pass = false;
val ticket = true;
if Or(pass, ticket) do
  stdio.println("enter");
else
  stdio.println("pay");
fi`), "enter",
        "Or accepts either condition. The rider has a ticket, so a pass is unnecessary.",
        "Try both values false. Then change Or to And and test the original rider again."],
      ["Return early", "The store has only seven units. What does it report for requests of eight and seven?",
        calls(`fnc supply(int wanted): int {
  if wanted > 7 do
    return 0;
  fi
  return wanted;
}`, ["supply(8)", "supply(7)"]), "0\n7",
        "A request for eight exits at the first return. A request for exactly seven passes the limit check and reaches the last return.",
        "Allow partial orders. For a request of eight, ship seven instead of declining it."],
      ["Guard an empty batch", "What totals appear for an empty batch and a batch of three?",
        calls(`fnc cost(int size): int {
  guard size > 0 { return 0; }
  return 4 + size * 2;
}`, ["cost(0)", "cost(3)"]), "0\n10",
        "When size is zero the guard exits before adding the fixed charge. Three items cost six plus a charge of four.",
        "Test a negative input. Should a real ordering system treat a negative quantity as an empty order?"],
      ["Pick a delivery zone", "A courier offers service for distances from 1 through 10 km. Which deliveries does this function accept? Predict the two printed numbers.",
        calls(`fnc serves(int km): int {
  if km > 0 && km < 10 do
    return 1;
  fi
  return 0;
}`, ["serves(1)", "serves(10)"]), "1\n0",
        "The lower limit accepts 1. The strict upper comparison rejects 10 even though the policy includes it.",
        "Repair the upper limit and test 0, 10 and 11. Use 1 for yes and 0 for no."]
    ],
    "Loops and lists": [
      ["Close the last gate", "Gates run from 1 to 4. Which numbers does the loop actually print?",
        body(`for (let gate = 1; gate < 4; gate++) do
  stdio.println(gate);
done`), "1\n2\n3",
        "The loop stops when gate reaches 4 because the test runs before each print.",
        "Repair the loop to include gate 4 without changing the starting gate."],
      ["Make several trips", "A van can carry four parcels per trip. How many trips move all nine parcels?",
        body(`let parcels = 9;
let trips = 0;
while parcels > 0 do
  set parcels <- parcels - 4;
  set trips <- trips + 1;
done
stdio.println(trips);`), "3",
        "After two trips, one parcel remains. The final trip takes it. The counter for parcels ends below zero because each iteration subtracts the full capacity.",
        "Adjust the last subtraction so the remaining parcel count stops at zero, then print that count."],
      ["Skip missing readings", "A negative number marks a missing sample. What total reaches the display?",
        body(`val readings = [5, -1, 4, -1, 3];
let total = 0;
for value in readings do
  if value < 0 do continue; fi
  set total <- total + value;
done
stdio.println(total);`), "12",
        "Each continue jumps to the next reading before the addition. The three valid samples add up to 12.",
        "Remove the continue line and calculate the effect of counting both missing samples."],
      ["Stop at the first gap", "A zero ends a run of packed crates. How many crates belong to the first run?",
        body(`val crates = [2, 4, 0, 7];
let count = 0;
for n in crates do
  if n eq 0 do break; fi
  set count <- count + n;
done
stdio.println(count);`), "6",
        "The loop adds 2 and 4 and then stops. The 7 belongs to a later run.",
        "Replace break with continue. Does the later run now contribute?"],
      ["Find the peak", "All temperatures are below zero. What maximum does the program find?",
        body(`val temperatures = [-8, -3, -6];
let peak = temperatures[0];
for t in temperatures do
  if t > peak do set peak <- t; fi
done
stdio.println(peak);`), "-3",
        "The first reading supplies a real starting value. Only −3 raises the peak. Starting at zero would invent a temperature above all the readings.",
        "Initialize peak to zero to reproduce that bug, then try a positive reading."],
      ["Look up the last stop", "A route has four stops. What does the program print for the stop count and the last stop number?",
        body(`val stops = [8, 12, 16, 23];
stdio.println(stops.size);
stdio.println(stops[stops.size - 1]);`), "4\n23",
        "The four positions have indices 0 through 3. Subtracting one from the length locates the last stop.",
        "Append another number inside the list and see whether the lookup follows it."],
      ["Build a waiting list", "Only groups of at least four people need a table reservation. Predict the number of reservations and the first reserved group size.",
        body(`val groups = [2, 4, 3, 6];
val waiting = new Array<int>();
for size in groups do
  if size >= 4 do waiting.add(size); fi
done
stdio.println(waiting.size);
stdio.println(waiting[0]);`), "2\n4",
        "The loop appends 4 and 6 in that order. The first element of the resulting two-element list is 4.",
        "Raise the minimum to five and predict both numbers again."]
    ],
    "Functions and cleanup": [
      ["Compose two prices", "A store discounts the goods before charging the service fee. What does the nested call print?",
        calls(`fnc discount(int price): int {
  return Integer.div_trunc(price, 2);
}

fnc service(int price): int {
  return price + 4;
}`, ["service(discount(30))"]), "19",
        "The inner call halves 30 to 15. The outer call adds four to that result.",
        "Reverse the calls. Which part of the bill receives a discount now?"],
      ["Count nested boxes", "There are three boxes inside one another with a final item at the center. In which order does unpack print the labels?",
        calls(`fnc unpack(int label): int {
  if label eq 0 do return 0; fi
  stdio.println(label);
  return unpack(label - 1);
}`, ["unpack(3)"]), "3\n2\n1\n0",
        "Each call prints its own label before moving inward. The innermost call returns 0, which main prints once.",
        "Start at label 1. Which line comes from main?"],
      ["Repeat a quote", "A card starts with a balance of 20. Does asking for a projected balance spend its funds?",
        `define class Card as
  mut int balance = 0;
  constructor(int opening) {
    self.balance = opening;
  }
  pub after(int fare): int {
    return self.balance - fare;
  }
end

` + body(`val card = new Card(20);
stdio.println(card.after(3));
stdio.println(card.after(5));`), "17\n15",
        "The method returns a calculation without assigning to balance. Each quote therefore starts from 20.",
        "Change the opening amount to 8. Does the second quote use the result of the first?"],
      ["Advance a status", "What stage is an order in after two transitions from Packed?",
        `define enum Stage as
  Packed
  Sent
  Arrived
end

fnc advance(Stage s): Stage {
  if s eq Stage.Packed do return Stage.Sent; fi
  return Stage.Arrived;
}

` + body(`val status = advance(advance(Stage.Packed));
if status eq Stage.Arrived do
  stdio.println("delivered");
else
  stdio.println("moving");
fi`), "delivered",
        "The inner call moves Packed to Sent. The outer call receives Sent and returns Arrived.",
        "Run the code with just one call to advance and compare the message."],
      ["Release on early return", "A reservation fails after opening a session. In what order do the messages and result appear?",
        calls(`fnc reserve(int available): int {
  stdio.println("open");
  defer || -> { stdio.println("close"); };
  if available < 1 do return 0; fi
  stdio.println("booked");
  return 1;
}`, ["reserve(0)"]), "open\nclose\n0",
        "The early return skips booked. The deferred action closes the session before main receives and prints the result.",
        "Try one available seat. Does the cleanup run on the successful path as well?"],
      ["Catch a failed request", "The first pickup slot is unavailable. What does the program print as it recovers?",
        `fnc book(int seats): int throws(Error) {
  if seats < 1 do throw new Error("full"); fi
  return seats - 1;
}

` + body(`try {
  stdio.println(book(0));
} catch (Error e) {
  stdio.println("waitlist");
} finally {
  stdio.println("done");
}`), "waitlist\ndone",
        "book throws before returning a number. The catch block prints waitlist and finally prints done.",
        "Try book(2). Which line is printed on both paths?"]
    ],
    "Actor messages": [
      ["Record a reversal", "A till records a sale, a partial refund and a second sale. Predict the balance after each message.",
        counter("a.send(18);\n  a.send(-5);\n  a.send(6);"), "18\n13\n19",
        "Each serial receive starts with the previous total. The negative message subtracts five before the last sale adds six.",
        "Move the refund to the end. Compare the intermediate balances and final balance."],
      ["Detect a replay", "A sender retries the same deposit after losing an acknowledgment. What does this counter actually print?",
        counter("val deposit = 25;\n  a.send(deposit);\n  a.send(deposit);"), "25\n50",
        "Both sends reach the actor. The actor adds each amount and has no request ID to distinguish a retry from a new deposit.",
        "Remove the second send. What information would the actor need to reject a retry but still allow two equal deposits?"],
      ["Send a snapshot", "A sender changes the quantity between sends. Which running totals appear?",
        counter("let quantity = 3;\n  a.send(quantity);\n  set quantity <- 7;\n  a.send(quantity);"), "3\n10",
        "The first message carries the integer 3. Reassigning quantity changes the next message to 7 and leaves the first message intact.",
        "Move the reassignment before both sends. Recalculate both totals."],
      ["Filter before sending", "Only accepted bids of at least 10 reach a running total. Predict one line per accepted bid.",
        counter("val bids = [5, 12, 10, 8];\n  for bid in bids do\n    if bid >= 10 do a.send(bid); fi\n  done"), "12\n22",
        "The sender skips 5 and 8. The actor sees 12 and then 10, so the second printed total is 22.",
        "Change the filter to require more than 10. How many messages now reach the actor?"],
      ["Compare a batch", "A sender combines two donations into one message and sends the third separately. How many lines appear, and what do they say?",
        counter("val first = 2;\n  val second = 6;\n  a.send(first + second);\n  a.send(4);"), "8\n12",
        "One handler runs for the combined donation of eight. The second handler adds four. Each receive prints once.",
        "Replace the combined send with two sends. Compare the number of lines and the final total."],
      ["Keep the highest bid", "A serial actor records the highest bid so far. What does it report after each bid?",
        `define serial actor Auction as
  state {
    let int best = 0;
  }
  receive(ActorMail<int> mail): void {
    val best = self.handle_state(critical-read |s| -> s.best);
    if mail.value > best do
      self.handle_state(critical-write |s| -> {
        s.best = mail.value;
      });
    fi
    stdio.println(self.handle_state(critical-read |s| -> s.best));
    return;
  }
end

` + body(`val sale = spawn Auction();
sale.send(9);
sale.send(6);
sale.send(12);`), "9\n9\n12",
        "The first bid raises the stored value to 9. The bid of 6 cannot replace it. The last bid raises it to 12.",
        "Make the second bid 15. Which later bids still change the actor’s state?"],
      ["Count arrivals", "A door sensor sends group sizes. Predict the number of groups that the actor reports after each arrival.",
        `define serial actor Door as
  state {
    let int groups = 0;
  }
  receive(ActorMail<int> mail): void {
    self.handle_state(critical-write |s| -> {
      s.groups = s.groups + 1;
    });
    stdio.println(self.handle_state(critical-read |s| -> s.groups));
    return;
  }
end

` + body(`val door = spawn Door();
door.send(5);
door.send(2);`), "1\n2",
        "The actor increments once per message. Its count describes how many groups arrived, regardless of group size.",
        "Change the update to count visitors using mail.value. Can you make the second line show seven?"]
    ],
    "Tasks and results": [
      ["Collect a result", "A task prepares three packs of four labels. What value does main print after waiting?",
        task(`val job = task { return 3 * 4; };
val labels = await job;
stdio.println(labels);`), "12",
        "The task returns 12 to its caller. Awaiting the handle gives main that result, which main prints once.",
        "Have main print the number of labels left after using two. Keep the task unchanged."],
      ["Combine two jobs", "One task counts packed orders and another counts pending orders. What total appears?",
        task(`val packed = task { return 14; };
val pending = task { return 6; };
val a = await packed;
val b = await pending;
stdio.println(a + b);`), "20",
        "Both jobs start before main asks for their results. The sum depends on their values, regardless of which finishes first.",
        "Swap the two await lines. Does changing the wait order change the total?"],
      ["Preserve output order", "The first job returns a shelf number and the second a bin number. Which number is printed first?",
        task(`val shelf = task { return 8; };
val bin = task { return 3; };
val first = await bin;
stdio.println(first);
val second = await shelf;
stdio.println(second);`), "3\n8",
        "Only main prints. It reads the bin result first and the shelf result second. These lines tell you the order of printing, independent of completion order.",
        "Read shelf first and bin second. Keep both tasks running before the first await."],
      ["Check a quote", "A task returns a delivery estimate. Which decision appears with a budget of 15?",
        task(`val request = task { return 7 * 2; };
val quote = await request;
if quote <= 15 do
  stdio.println("book");
else
  stdio.println("review");
fi`), "book",
        "The task computes 14. Main waits for the estimate and compares it with 15 before committing to delivery.",
        "Make the estimate exactly 15, then try 16. Does the boundary match the budget?"],
      ["Resume after a wait", "The helper pauses briefly. Predict what main prints before and after it waits for the task.",
        `suspends fnc read_scale(): int {
  await sleeper(10);
  return 24;
}

` + task(`val reading = task { return await read_scale(); };
stdio.println("requested");
val grams = await reading;
stdio.println(grams);`), "requested\n24",
        "Main prints requested before its await. The suspended helper supplies 24, and only then can main print the reading.",
        "Change the delay to 30 milliseconds. Which print statements depend on the delay?"],
      ["Choose the cheaper route", "Two tasks return fares for different routes. What fare is displayed?",
        task(`val rail = task { return 16; };
val bus = task { return 11; };
val a = await rail;
val b = await bus;
stdio.println(a < b ? a : b);`), "11",
        "Main waits for both fares before comparing them. The rail fare is higher, so the expression chooses the bus fare.",
        "Reduce the rail fare to 9. Would choosing the first result received always find the cheaper route?"],
      ["Report a shortage", "An inventory check returns fewer items than requested. How many units does Checkout still need?",
        task(`val stock = task { return 4; };
val wanted = 9;
val available = await stock;
val missing = wanted - available;
stdio.println(missing);`), "5",
        "Checkout requests nine units and the task reports four in stock. The subtraction works for a shortage but can produce a negative number when stock exceeds demand.",
        "Repair the calculation so a stock count of 12 reports zero missing units. Retest with four in stock."]
    ]
  };

  workshop.extend(groups,body,task);
  const menu = $("example-menu");
  const code = $("example-source");
  const guess = $("example-guess");
  const output = $("example-out");
  const run = $("example-run");
  const stop = $("example-stop");
  const next = $("example-next");
  const exercises = [];
  for (const [label, lessons] of Object.entries(groups)) {
    const group = labUI.node(menu, "optgroup");
    group.label = label;
    for (const lesson of lessons) {
      const number = exercises.push(lesson);
      group.append(new Option(number + ". " + lesson[0], String(number)));
    }
  }
  let cancel;
  function clearResult() {
    cancel?.();
    output.textContent = "";
    $("example-notes").hidden = true;
  }
  function restore() {
    clearResult();
    const [, prompt, source] = exercises[menu.selectedIndex];
    $("example-question").textContent = prompt;
    notebook.draft("example-"+menu.value,code,source);
    code.rows = Math.min(source.split("\n").length + 1, 17);
    guess.value = "";
    next.disabled = menu.selectedIndex === exercises.length - 1;
  }
  function changeLesson() {
    restore();
    $("example-question").focus();
  }
  menu.onchange = () => {notebook.save("example",menu.value);restore();};
  $("example-restore").onclick = () => {notebook.save("example-"+menu.value,undefined);restore();};
  playButton(run.parentNode,()=>code.value);
  window.addEventListener("assessment-practice",e=>{
    if(e.detail==="prediction"){menu.value="88";menu.onchange();}
  });
  window.addEventListener("clear-practice",()=>{menu.selectedIndex=0;restore();});
  if([...menu.options].some(o=>o.value===notebook.get("example")))menu.value=notebook.get("example");
  next.onclick = () => {
    menu.selectedIndex++;
    notebook.save("example",menu.value);
    changeLesson();
  };
  code.oninput = () => {clearResult();notebook.save("example-"+menu.value,code.value);};
  guess.oninput = clearResult;
  stop.onclick = () => cancel?.();
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#examples") cancel?.();
  });
  run.onclick = () => {
    if (!guess.value.trim()) {
      output.textContent = "Enter a prediction before running the code.";
      guess.focus();
      return;
    }
    clearResult();
    const prediction = guess.value.trim();
    const [, , original, expected, reason, followUp] = exercises[menu.selectedIndex];
    const edited = code.value !== original;
    run.disabled = true;
    stop.disabled = false;
    cancel = runProgram(code.value, output, (text, success, truncated) => {
      cancel = undefined;
      run.disabled = false;
      stop.disabled = true;
      if (!success) {
        output.textContent = text;
        return;
      }
      const verdict = truncated ? "Output truncated. Try a shorter run." :
        text === prediction ? "Prediction matched." : "Prediction differed.";
      output.textContent = verdict + "\nYour prediction\n" + prediction +
        "\nPrinted output\n" + (text || "(no output)");
      if(!edited && !truncated && text===prediction && text===expected && menu.value==="88")learning.passed("prediction");
      $("example-reference").textContent = expected;
      $("example-why").textContent = reason;
      $("example-try").textContent = followUp;
      $("example-heading").textContent = edited ? "How the original program works" : "Why it prints this";
      $("example-notes").hidden = false;
    });
  };
  restore();
})();

// A guided trace. Only a correct decision advances the model to its next state.
(() => {
  const steps = [
    {
      title: "Dispatch the first message",
      trace: ["Add 3 → Remove 1", "2 mugs · idle", "2 mugs · version 1"],
      prompt: "Cart handles one message at a time, oldest first. Adding mugs requires a reply from Stock. Which action should Cart take first?",
      choices: ["Remove one mug while Stock checks the other three", "Start Add 3 and ask Stock to reserve three mugs", "Add three mugs now and ask Stock to confirm later"],
      feedback: ["Remove 1 arrived second. It must wait for the first receive to finish.", "Cart asks Stock to reserve three. The count stays at two until Stock confirms.", "If Stock refuses the reservation, the cart would already include unavailable mugs."],
      answer: 1,
      hint: "Read the mailbox from left to right. Which request has permission to change the count yet?"
    },
    {
      title: "Wait for Stock",
      trace: ["Remove 1", "2 mugs · Add 3 suspended", "2 mugs · version 1"],
      prompt: "Cart pauses until Stock replies. An unrelated actor is ready. What can the worker thread do?",
      choices: ["Run the other actor while Remove 1 stays queued", "Run Remove 1 inside Cart while Add 3 is suspended", "Stay reserved for Cart until the reply arrives"],
      feedback: ["The worker is free, but Add 3 still occupies Cart’s only receive slot. Stock confirms. Cart resumes, reaches five mugs, then processes Remove 1.", "Suspension keeps the first receive active. A serial Cart cannot start a second one yet.", "The paused receive keeps its local values and resume point, so it can release the thread."],
      answer: 0,
      hint: "A receive can keep its place in Cart even when it gives up the worker. Which work needs that same place?"
    },
    {
      title: "Save this cart only",
      trace: ["Empty", "4 mugs · idle", "2 mugs · version 1"],
      prompt: "The host must let Cart save carts/42 without allowing it to change any other shopper’s cart. Which grant is sufficient and narrow enough?",
      choices: ["Write to all carts, with carts/42 as the default", "Read carts/42 and receive its filename", "Write only to carts/42"],
      feedback: ["A default is a suggestion. A mistaken filename could still overwrite another cart.", "A filename identifies a destination. Reading the file gives no permission to update it.", "The host checks the destination and allows this write. A complete snapshot of four mugs replaces the old snapshot."],
      answer: 2,
      hint: "Suppose a bug sends carts/43. Which rule would still protect that shopper?"
    },
    {
      title: "Recover after a crash",
      trace: ["Empty", "Crashed · private state lost", "4 mugs · version 2"],
      prompt: "Orders restarts Cart. Both changes were included in the latest snapshot and no later events exist. What should the new Cart do before checkout?",
      choices: ["Restore version 2 and apply Add 3 and Remove 1 again", "Restore version 2 and use its count directly", "Start with version 1 because the mailbox is empty"],
      feedback: ["That would apply both changes twice and charge for six mugs.", "Version 2 already includes both changes. The new instance restores four mugs and is ready for checkout.", "An empty mailbox shows no pending messages. Version 1 still misses the completed changes."],
      answer: 1,
      hint: "Compare the saved version with the last completed message. Which changes are still missing from the snapshot?"
    }
  ];
  const code = $("project-code"), guess = $("project-guess"), output = $("project-out");
  const start = $("project-run"), stop = $("project-stop"), next = $("project-next");
  const choices = $("project-choices"), feedback = $("project-feedback");
  const log = $("project-history").querySelector("ol"), hint = $("project-hint");
  let index, misses, firstTry, runs, cancel;
  function save(at=index,done=false){
    notebook.save("cart",{index:at,firstTry,runs,done,missed:at===index && misses>0,code:code.value});
  }
  const inputs=[1,3,4,5,8], expected=[7,21,24,31,52];
  function cartProgram(){
    return code.value+"\n\n"+program(inputs.map(n=>"stdio.println(price("+n+"));").join("\n  "));
  }
  playButton(start.parentNode,cartProgram);
  function showTrace(values) {
    $("project-trace").querySelectorAll("span").forEach((item,i)=>item.textContent=values[i]);
  }
  function showStep() {
    const step=steps[index];
    misses=0;
    showTrace(step.trace);
    $("project-title").textContent=(index+1)+" / "+steps.length+" · "+step.title;
    $("project-prompt").textContent=step.prompt;
    hint.open=false;
    hint.querySelector("p").textContent=step.hint;
    feedback.textContent="";
    next.hidden=true;
    choices.replaceChildren();
    step.choices.forEach((text,i)=>{
      const button=labUI.node(choices,"button",text);
      button.onclick=()=>{
        const correct=i===step.answer;
        feedback.toggleAttribute("data-miss",!correct);
        feedback.textContent=(correct?"Correct. ":"Try again. ")+step.feedback[i];
        if(!correct){ misses++;save();return; }
        if(!misses)firstTry++;
        save(index+1);
        for(const b of choices.children)b.disabled=true;
        labUI.node(log,"li",step.title+" · "+step.feedback[i]);
        $("project-history").hidden=false;
        next.textContent=index===steps.length-1?"Start mastery check":"Continue";
        next.hidden=false;
        next.focus();
      };
    });
  }
  next.onclick=()=>{
    if(++index<steps.length){
      showStep();
      $("project-title").focus();
    }else finalCheck();
  };
  function finalCheck(){
      showTrace(["Empty","4 mugs · restored","4 mugs · version 2"]);
      $("project-step").hidden=true;
      $("project-final").hidden=false;
      if(location.hash==="#project")$("project-final").querySelector("h2").focus();
  }
  function halt(){ cancel?.(); cancel=null; }
  function edit(){ halt(); output.textContent=""; }
  code.oninput=()=>{edit();save();};
  guess.oninput=edit;
  stop.onclick=halt;
  window.addEventListener("hashchange",halt);
  start.onclick=()=>{
    if(!guess.reportValidity())return;
    start.disabled=true;
    stop.disabled=false;
    runs++;
    save();
    cancel=runProgram(cartProgram(),output,(text,ok,truncated)=>{
      cancel=null;
      start.disabled=false;
      stop.disabled=true;
      if(!ok||truncated){output.textContent=truncated?"Too much output. Return just the price for each cart.":text;return;}
      const observed=text.split("\n");
      const cases=inputs.map((n,i)=>n+" mug"+(n===1?"":"s")+" · expected "+expected[i]+" · got "+(observed[i]??"no result"));
      const passed=text===expected.join("\n");
      const predicted=guess.valueAsNumber===expected[2];
      if(!passed||!predicted){
        output.textContent=[predicted?"Prediction correct.":"Recheck the price of four mugs.",passed?"All five code tests passed.":"The program must produce one correct total per cart.",...cases].join("\n");
        return;
      }
      save(index,true);
      learning.passed("cart");
      summary();
    });
  };
  function summary(){
      $("project-step").hidden=true;
      $("project-final").hidden=true;
      $("project-summary").hidden=false;
      $("project-summary").querySelector("p").textContent="All "+steps.length+" decisions solved · "+firstTry+" correct on the first try · prediction correct · 5 of 5 code tests passed in "+runs+(runs===1?" run.":" runs.");
      if(location.hash==="#project")$("project-summary").querySelector("h2").focus();
  }
  function reset(){
    edit();
    index=firstTry=runs=0;
    log.replaceChildren();
    $("project-history").open=false;
    $("project-history").hidden=true;
    $("project-step").hidden=false;
    $("project-final").hidden=$("project-summary").hidden=true;
    $("project-final").querySelector("details").open=false;
    code.value="fnc price(int mugs): int {\n  if mugs > 4 do\n    return mugs * 7 - 4;\n  fi\n  return mugs * 7;\n}";
    guess.value="";
    showStep();
  }
  $("project-reset").onclick=()=>{notebook.save("cart",undefined);reset();$("project-title").focus();};
  window.addEventListener("clear-practice",reset);
  window.addEventListener("assessment-practice",e=>{
    if(e.detail==="cart" && notebook.get("cart")?.done)$("project-reset").click();
  });
  reset();
  const saved=notebook.get("cart");
  if(saved && Number.isInteger(saved.index) && saved.index>=0 && saved.index<=steps.length){
    index=saved.index;
    firstTry=Math.max(0,Math.min(index,Number(saved.firstTry)||0));
    runs=Math.max(0,Number(saved.runs)||0);
    if(typeof saved.code==="string" && saved.code.length<=code.maxLength)code.value=saved.code;
    for(const step of steps.slice(0,index))labUI.node(log,"li",step.title+" · "+step.feedback[step.answer]);
    $("project-history").hidden=!index;
    if(index<steps.length){showStep();misses=saved.missed?1:0;}
    else if(saved.done)summary();
    else finalCheck();
  }
})();
