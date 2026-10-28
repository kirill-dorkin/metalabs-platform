// TypeScript #5 · Самостоятельно · Банковский счёт — решение
class Account {
  static count = 0;
  private balance = 0;
  private history: string[] = [];

  constructor(public readonly owner: string) {
    Account.count++;
  }

  deposit(amount: number): void {
    this.balance += amount;
    this.history.push("+" + amount);
  }

  withdraw(amount: number): boolean {
    if (amount > this.balance) return false;
    this.balance -= amount;
    this.history.push("-" + amount);
    return true;
  }

  getBalance(): number {
    return this.balance;
  }

  getHistory(): string[] {
    return [...this.history];
  }
}

const acc = new Account("Айдай");
console.log(acc.owner);
acc.deposit(1000);
console.log(acc.getBalance());
console.log(acc.withdraw(300), acc.getBalance());
console.log(acc.withdraw(5000), acc.getBalance());
console.log(acc.getHistory().join(", "));
console.log("Владелец:", acc.owner);

new Account("Эмир");
console.log(Account.count);

class SavingsAccount extends Account {
  constructor(owner: string, private rate: number) {
    super(owner);
  }

  addInterest(): void {
    this.deposit((this.getBalance() * this.rate) / 100);
  }
}

const savings = new SavingsAccount("Чынара", 10);
savings.deposit(1000);
savings.addInterest();
console.log(savings.getBalance());
