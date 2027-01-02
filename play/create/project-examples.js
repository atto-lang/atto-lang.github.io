// Example projects with types that one file defines and another one imports.
// The first file is the entry. `result` is what its main() returns.
export const exampleProjects = [
  {
    id: 'classes',
    title: 'Classes: a bank account',
    result: 65,
    files: [
      ['main.atto', `import class Account from "./bank/account.atto";

pub fnc main(): int {
  let account = new Account(50);
  account.deposit(30);

  // The account has 80, so the second withdrawal is refused.
  val first = account.withdraw(15);
  val second = account.withdraw(100);
  if (first and !second) { return account.get_balance(); }
  return 0;
}
`],
      ['bank/account.atto', `import fnc is_allowed from "./rules.atto";

define pub class Account as
  let int balance;

  pub constructor(int balance) { self.balance = balance; }

  pub deposit(mut self, int amount): int {
    set self.balance <- self.balance + amount;
    return self.balance;
  }

  pub withdraw(mut self, int amount): bool {
    if (!is_allowed(self.balance, amount)) { return false; }
    set self.balance <- self.balance - amount;
    return true;
  }

  pub get_balance(self): int { return self.balance; }
end
`],
      ['bank/rules.atto', `pub fnc is_allowed(int balance, int amount): bool {
  return amount > 0 and amount <= balance;
}
`],
    ],
  },
  {
    id: 'structs',
    title: 'Structs: points and rectangles',
    result: 24,
    files: [
      ['main.atto', `import type Point, fnc move_by from "./geometry/point.atto";
import fnc area_between from "./geometry/area.atto";

pub fnc main(): int {
  val start = Point{x: 1, y: 2};
  val Point end_point = move_by(start, 6, 4);
  return area_between(start, end_point);
}
`],
      ['geometry/point.atto', `define pub struct Point as
  int x;
  int y;
end

pub fnc move_by(Point p, int dx, int dy): Point {
  return Point{x: p.x + dx, y: p.y + dy};
}
`],
      ['geometry/area.atto', `import type Point from "./point.atto";

fnc distance(int a, int b): int { return a > b ? a - b : b - a; }

pub fnc area_between(Point a, Point b): int {
  return distance(a.x, b.x) * distance(a.y, b.y);
}
`],
    ],
  },
  {
    id: 'enums',
    title: 'Enums: a traffic light',
    result: 95,
    files: [
      ['main.atto', `import enum Light from "./light.atto";
import fnc (next_light, seconds) from "./timing.atto";

// The seconds of one full round: green, yellow, red.
pub fnc main(): int {
  let light = Light.Green;
  let total = 0;
  for (let i = 0; i < 3; set i <- i + 1) {
    set total <- total + seconds(light);
    set light <- next_light(light);
  }
  return light eq Light.Green ? total : 0;
}
`],
      ['light.atto', `define pub enum Light as
  Green
  Yellow
  Red
end
`],
      ['timing.atto', `import enum Light from "./light.atto";

pub fnc next_light(Light light): Light {
  return match light over
    on Light.Green -> Light.Yellow,
    on Light.Yellow -> Light.Red,
    on Light.Red -> Light.Green
  end;
}

pub fnc seconds(Light light): int {
  return match light over
    on Light.Green -> 50,
    on Light.Yellow -> 5,
    on Light.Red -> 40
  end;
}
`],
    ],
  },
  {
    id: 'modules',
    title: 'Modules: two with the same function name',
    result: 3720,
    files: [
      ['main.atto', `import module hours from "./time/hours.atto";
import module minutes as m from "./time/minutes.atto";

// Both modules have a function called to_seconds.
pub fnc main(): int {
  return hours.to_seconds(1) + m.to_seconds(2);
}
`],
      ['time/hours.atto', `import module minutes from "./minutes.atto";

define pub module hours as
  pub fnc to_seconds(int count): int { return minutes.to_seconds(count * 60); }
end
`],
      ['time/minutes.atto', `define pub module minutes as
  pub fnc to_seconds(int count): int { return count * 60; }
end
`],
    ],
  },
  {
    id: 'mixed',
    title: 'All of them together: a small shop',
    result: 102,
    files: [
      ['main.atto', `import class Cart from "./shop/cart.atto";
import type Item, fnc line_price from "./shop/item.atto";
import enum Kind from "./shop/kind.atto";
import module delivery from "./shop/delivery.atto";

pub fnc main(): int {
  let cart = new Cart();
  cart.add(line_price(Item{price: 20, count: 2}, Kind.Book));
  cart.add(line_price(Item{price: 25, count: 2}, Kind.Toy));
  val total = cart.get_total();
  return total + delivery.price(total);
}
`],
      ['shop/kind.atto', `define pub enum Kind as
  Book
  Toy
end
`],
      ['shop/item.atto', `import enum Kind from "./kind.atto";

define pub struct Item as
  int price;
  int count;
end

// A book has a lower tax than a toy.
pub fnc line_price(Item item, Kind kind): int {
  val tax = kind eq Kind.Book ? 1 : 5;
  return (item.price + tax) * item.count;
}
`],
      ['shop/cart.atto', `define pub class Cart as
  let int total;

  pub constructor() { self.total = 0; }

  pub add(mut self, int price): int {
    set self.total <- self.total + price;
    return self.total;
  }

  pub get_total(self): int { return self.total; }
end
`],
      ['shop/delivery.atto', `define pub module delivery as
  // Free from 100.
  pub fnc price(int total): int { return total >= 100 ? 0 : 7; }
end
`],
    ],
  },
];
