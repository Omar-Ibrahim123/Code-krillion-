/** What's written on the walls. Keep it to things everyone knows: it scrolls past during questions. */

export const CODE = `# homework_3.py    due: yesterday
import random

def bubble_sort(nums):
    n = len(nums)
    for i in range(n):
        for j in range(n - i - 1):
            if nums[j] > nums[j + 1]:
                swap(nums, j, j + 1)  # bug is here
    return nums        # don't tell anyone

class Node:
    def __init__(self, value):
        self.value = value
        self.next = None

class LinkedList:
    def __init__(self):
        self.head = None

    def push(self, value):
        node = Node(value)
        node.next = self.head
        self.head = node

    def find(self, value):
        here = self.head
        while here is not None:
            if here.value == value:
                return here
            here = here.next
        return None    # TODO: ask why

def binary_search(nums, target):
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

# this function has no purpose
# removing it breaks everything
def dont_touch():
    x = 7
    return x

def fibonacci(n):
    if n < 2:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

# print("here")
# print("here 2")
# print("why")

def is_even(n):
    if n == 0:
        return True
    if n == 1:
        return False
    return is_even(n - 2)    # hope it's positive

def train(model, data, epochs=10):
    for epoch in range(epochs):
        for x, y in data:
            guess = model(x)
            model.learn(guess, y)
        print("epoch", epoch, "still bad")
    return model

class Cat:
    def __init__(self, name):
        self.name = name
        self.lives = 9

    def push_off_desk(self, thing):
        thing.y = 0
        return "meow"

password = "hunter2"    # move this later

def main():
    random.seed(4)    # chosen by fair dice roll
    nums = [5, 3, 8, 1, 9, 2]
    print(bubble_sort(nums))
    print("it works on my machine")

if __name__ == "__main__":
    main()

# end of file
# nobody reads this far
# are you falling?`.split("\n");

export const FILES: [indent: number, name: string][] = [
  [0, "v cs101"], [1, "homework_1"], [1, "homework_2"], [1, "homework_3"], [1, "model.py"], [0, "v data"], [1, "cats.csv"], [1, "dogs.csv"], [0, "> venv"], [0, "> old"], [0, "> old_old"], [0, "> backup"],
  [0, "v notes"], [1, "todo.txt"], [1, "todo2.txt"], [1, "ideas"], [0, "> secret"], [0, "> memes"], [0, "v final"], [1, "FINAL"], [1, "FINAL_2"], [1, "REAL_ONE"], [0, "> trash"],
];

export const TERMINAL = `$ ls
homework_1  homework_2  homework_3  model.py  nope.txt
$ python train.py --epochs 10
epoch  1/10  [##########..............]  loss 2.3026
epoch  2/10  [##############..........]  loss 1.8841
epoch  3/10  [#################.......]  loss 9.9999
epoch  4/10  [####################....]  loss nan
$ python train.py --epochs 10 --please
$ show tree
                  [8]
              ___/   \\___
           [3]           [10]
          /   \\              \\
       [1]     [6]            [14]
              /   \\          /
           [4]     [7]    [13]
$ whoami
bug
$ git push
! [rejected]  main -> main  (you know why)
$ git push --force
$ history | tail -3
  511  git push --force
  512  how to undo git push --force
  513  exit
$ ping brain
PING brain: 56 data bytes
Request timeout for seq 0
Request timeout for seq 1
Request timeout for seq 2
$ cat nope.txt
nope
$ sudo make me a sandwich
[sudo] password for bug:
sorry, try again.
$ cowsay moo
  _____
 < moo >
  -----
     \\  ^__^
      \\ (oo)\\_______
        (__)\\       )\\/\\
            ||----w |
            ||     ||
$ npm install
added 1,204 packages in 9m
203 packages are looking for funding
$ du -sh node_modules
2.1G  node_modules
$ ./run_tests
  ok  1  adds two numbers
  ok  2  adds two other numbers
FAIL  3  does anything else
$ ./run_tests --only 1,2
all tests passed
$ uptime
up 1,947 days, 1 moth
$ sl
      ====        ________
  _D _|  |_______/        \\__I_I__
   |(_)---  |   H\\________/ |   |
   /     |  |   H  |  |     |   |
  |      |  |   H  |__-------------
$ exit
there is no exit. keep falling.
$ man life
No manual entry for life
$ find . -name "motivation"
$ echo $?
0
$ clear
$ clear
$ claer
claer: command not found
$ python
>>> 0.1 + 0.2
0.30000000000000004
>>> "2" * 3
'222'
>>> exit
Use exit() to exit
>>> exit()
$ curl wttr
dark, 0 windows
$ tail -f /dev/null`.split("\n");

export const PROCESSES = ["  1  init         0", " 42  answer      42", "404  not_found    ?", "512  browser     97", "513  browser     97", "514  browser     97", "700  moth         1", "808  drums        4", "911  help         9", "999  updater     50"];

/** Hidden in the hex dump, one row at a time. */
export const WHISPERS = ["why is it always", "off by one", "hello from 1947", "do not read this", "free me", "you dropped this: }", "null was here", "still falling?", "segfault incoming", "turn back"];
