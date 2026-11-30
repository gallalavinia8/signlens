export type Sign = {
  word: string;
  category: string;
  description: string;
  /** Base handshape (fingerspelling letter) used for the diagram when no video/GIF is available. */
  hand?: string;
  related?: string[];
  kind?: "sign" | "phrase";
};

export const signCategories = [
  "All",
  "Greetings",
  "Daily Life",
  "Family",
  "People",
  "School",
  "Food",
  "Feelings",
  "Questions",
  "Time",
  "Colors",
  "Places",
  "Actions",
  "Animals",
  "Emergency"
];

const s = (word: string, category: string, description: string, hand?: string, related?: string[]): Sign => ({ word, category, description, hand, related, kind: "sign" });

export const signs: Sign[] = [
  // Greetings
  s("Hello", "Greetings", "Flat hand at the forehead, move outward like a salute.", "B", ["Goodbye", "Nice to meet you"]),
  s("Goodbye", "Greetings", "Open hand facing out, fold the fingers down and up (a wave).", "B", ["Hello", "See you later"]),
  s("Thank you", "Greetings", "Fingertips at the chin, move hand forward and down.", "B", ["Please", "You're welcome"]),
  s("Please", "Greetings", "Flat hand on chest, move in a circle.", "B", ["Thank you", "Sorry"]),
  s("Sorry", "Greetings", "A-hand (fist) on chest, move in a circle.", "A", ["Please", "Excuse me"]),
  s("Yes", "Greetings", "S-hand (fist) nods up and down like a head nodding.", "S", ["No", "OK"]),
  s("No", "Greetings", "Index and middle fingers snap closed onto the thumb.", "U", ["Yes", "Not"]),
  s("Excuse me", "Greetings", "Fingertips brush forward across the flat palm of the other hand.", "B", ["Sorry", "Please"]),
  s("You're welcome", "Greetings", "Flat hand sweeps in toward the body, palm up.", "B", ["Thank you"]),
  s("Good", "Greetings", "Fingertips at the chin, move down onto the other open palm.", "B", ["Bad", "Fine"]),
  s("Bad", "Greetings", "Fingertips at the chin, flip the hand down and away.", "B", ["Good"]),
  s("Fine", "Greetings", "Open 5-hand, tap the thumb on the chest.", "B", ["Good", "How are you?"]),
  s("OK", "Greetings", "Fingerspell O-K.", "O", ["Yes", "Fine"]),
  s("Name", "Greetings", "H-hands, tap the middle finger of one on the index finger of the other twice.", "H", ["What is your name?"]),
  s("Meet", "Greetings", "Two index fingers pointing up come together.", "D", ["Nice to meet you", "Friend"]),

  // Daily Life
  s("Help", "Daily Life", "Thumbs-up fist on flat palm, lift both up.", "A", ["Emergency", "Need"]),
  s("Home", "Daily Life", "Bunched fingers touch cheek near mouth, then near ear.", "O", ["House", "Sleep"]),
  s("Friend", "Daily Life", "Hook index fingers together, then switch.", "X", ["Meet", "Love"]),
  s("Work", "Daily Life", "S-hand taps the back of the other S-hand twice.", "S", ["Job", "School"]),
  s("Sleep", "Daily Life", "Open hand in front of face pulls down, closing as the eyes close.", "B", ["Tired", "Bed"]),
  s("Bathroom", "Daily Life", "T-hand shakes side to side.", "T", ["Wash", "Water"]),
  s("Wash", "Daily Life", "A-hands rub against each other in small circles.", "A", ["Bathroom", "Clean"]),
  s("Clean", "Daily Life", "Flat hand wipes across the other flat palm.", "B", ["Wash"]),
  s("Phone", "Daily Life", "Y-hand held at the ear like a phone.", "Y", ["Call", "Text"]),
  s("Money", "Daily Life", "Bunched fingers tap the open palm twice.", "O", ["Buy", "Pay"]),
  s("Buy", "Daily Life", "Bunched fingers on palm, move forward and up.", "O", ["Money", "Store"]),
  s("Car", "Daily Life", "S-hands hold and turn an imaginary steering wheel.", "S", ["Drive", "Bus"]),
  s("Need", "Daily Life", "X-hand bends down twice.", "X", ["Want", "Help"]),
  s("Want", "Daily Life", "Claw hands, palms up, pull toward the body.", "C", ["Need", "Like"]),
  s("Like", "Daily Life", "Thumb and middle finger at the chest pull out and close.", "B", ["Love", "Want"]),
  s("Love", "Daily Life", "Cross both fists over the heart.", "S", ["Like", "Friend"]),
  s("Finish", "Daily Life", "Open 5-hands, palms in, flick out to palms down.", "B", ["Done", "Stop"]),
  s("Stop", "Daily Life", "Edge of flat hand chops down onto the other palm.", "B", ["Wait", "Finish"]),
  s("Wait", "Daily Life", "Open hands, palms up, wiggle the fingers.", "B", ["Stop", "Later"]),
  s("Understand", "Daily Life", "S-hand at the temple, flick the index finger up.", "S", ["Know", "I don't understand"]),
  s("Know", "Daily Life", "Fingertips tap the forehead.", "B", ["Understand", "Think"]),
  s("Again", "Daily Life", "Bent hand arcs over and lands in the other palm.", "B", ["Can you repeat that?"]),
  s("Deaf", "People", "Index finger touches near the ear, then near the mouth.", "D", ["Hearing", "Sign language"]),
  s("Hearing", "People", "Index finger rolls forward in small circles in front of the mouth.", "D", ["Deaf"]),
  s("Sign language", "People", "Index fingers circle alternately toward the body, then L-hands shake apart.", "L", ["Deaf", "Interpreter"]),
  s("Interpreter", "People", "F-hands twist back and forth, then the person marker (flat hands down the sides).", "F", ["Sign language", "Deaf"]),

  // Family & People
  s("Mother", "Family", "Open 5-hand, thumb taps the chin.", "B", ["Father", "Family"]),
  s("Father", "Family", "Open 5-hand, thumb taps the forehead.", "B", ["Mother", "Family"]),
  s("Family", "Family", "F-hands circle out and around until the pinkies touch.", "F", ["Mother", "Father"]),
  s("Brother", "Family", "L-hand from the forehead lands on the other L-hand.", "L", ["Sister", "Family"]),
  s("Sister", "Family", "L-hand from the jaw lands on the other L-hand.", "L", ["Brother", "Family"]),
  s("Baby", "Family", "Arms cradle and rock an imaginary baby.", "B", ["Child", "Family"]),
  s("Child", "Family", "Flat hand, palm down, pats the height of a child.", "B", ["Baby", "Family"]),
  s("Grandmother", "Family", "MOTHER, then the open hand arcs forward twice.", "B", ["Grandfather", "Mother"]),
  s("Grandfather", "Family", "FATHER, then the open hand arcs forward twice.", "B", ["Grandmother", "Father"]),
  s("Man", "People", "Thumb at the forehead, then moves down to the chest.", "B", ["Woman", "Father"]),
  s("Woman", "People", "Thumb at the chin, then moves down to the chest.", "B", ["Man", "Mother"]),
  s("Person", "People", "Flat hands, palms facing, move down the sides of the body.", "B", ["Man", "Woman"]),

  // School
  s("Teacher", "School", "Hands at temples move forward, then down the sides.", "O", ["Student", "School"]),
  s("Student", "School", "Grab from the palm and bring to the forehead, then the person marker.", "O", ["Teacher", "Learn"]),
  s("School", "School", "Clap the top hand down onto the bottom palm twice.", "B", ["Teacher", "Class"]),
  s("Book", "School", "Palms together, open like a book.", "B", ["Read", "School"]),
  s("Learn", "School", "Grab from the palm and place at the forehead.", "O", ["Study", "Teacher"]),
  s("Study", "School", "Fingers wiggle toward the open palm.", "B", ["Learn", "Book"]),
  s("Read", "School", "V-hand moves down the flat palm like eyes reading.", "V", ["Book", "Write"]),
  s("Write", "School", "Pinch fingers and write across the open palm.", "O", ["Read", "Paper"]),
  s("Class", "School", "C-hands circle outward until the pinkies touch.", "C", ["School", "Student"]),
  s("Test", "School", "Index fingers draw question marks down, then open.", "X", ["Quiz", "Study"]),
  s("Computer", "School", "C-hand moves up the forearm.", "C", ["Work", "Phone"]),

  // Food
  s("Water", "Food", "W-hand, tap index finger on the chin twice.", "W", ["Drink", "Thirsty"]),
  s("Eat", "Food", "Bunched fingertips tap the lips.", "O", ["Food", "Hungry"]),
  s("Drink", "Food", "C-hand tips toward the mouth like a cup.", "C", ["Water", "Thirsty"]),
  s("Food", "Food", "Bunched fingertips tap the lips (same as EAT).", "O", ["Eat", "Hungry"]),
  s("Hungry", "Food", "C-hand moves down the chest.", "C", ["Eat", "Thirsty"]),
  s("Thirsty", "Food", "Index finger traces down the throat.", "D", ["Drink", "Water"]),
  s("Milk", "Food", "Squeeze an S-hand open and closed, like milking.", "S", ["Drink"]),
  s("Rice", "Food", "R-hand scoops from the open palm to the mouth.", "R", ["Eat", "Food"]),
  s("Coffee", "Food", "S-hand grinds in a circle on top of the other S-hand.", "S", ["Drink", "Tea"]),
  s("Apple", "Food", "X-hand knuckle twists on the cheek.", "X", ["Fruit", "Food"]),
  s("More", "Food", "Flat-O hands tap the fingertips together twice.", "O", ["Finish", "Want"]),

  // Feelings
  s("Happy", "Feelings", "Flat hand brushes up the chest twice.", "B", ["Sad", "Excited"]),
  s("Sad", "Feelings", "Open hands in front of the face move down.", "B", ["Happy", "Cry"]),
  s("Angry", "Feelings", "Claw hand at the face pulls away and tightens.", "C", ["Sad", "Frustrated"]),
  s("Scared", "Feelings", "Fists at the chest open quickly into 5-hands.", "S", ["Help", "Worried"]),
  s("Tired", "Feelings", "Bent hands on the chest roll down.", "B", ["Sleep", "Sick"]),
  s("Sick", "Feelings", "Middle finger touches the forehead and the stomach.", "B", ["Hurt", "Doctor"]),
  s("Excited", "Feelings", "Middle fingers alternate brushing up the chest.", "B", ["Happy"]),
  s("Worried", "Feelings", "Flat hands circle alternately in front of the face.", "B", ["Scared"]),
  s("Proud", "Feelings", "A-hand thumb slides up the chest.", "A", ["Happy"]),
  s("Frustrated", "Feelings", "Back of the bent hand taps the chin.", "B", ["Angry"]),

  // Questions
  s("What", "Questions", "Open hands, palms up, shake side to side with lowered eyebrows.", "B", ["Who", "Why"]),
  s("Who", "Questions", "Index finger circles in front of the lips.", "D", ["What", "Where"]),
  s("Where", "Questions", "Index finger points up and shakes side to side.", "D", ["What", "When"]),
  s("When", "Questions", "Index finger circles and lands on the other index finger.", "D", ["Time", "Where"]),
  s("Why", "Questions", "Fingertips at the forehead pull away into a Y-hand.", "Y", ["What", "How"]),
  s("How", "Questions", "Bent hands knuckle-to-knuckle roll forward.", "B", ["Why", "How are you?"]),
  s("Which", "Questions", "A-hands, thumbs up, move up and down alternately.", "A", ["What"]),

  // Time
  s("Today", "Time", "NOW + DAY: Y-hands drop, then the index arm sweeps down.", "Y", ["Tomorrow", "Yesterday"]),
  s("Tomorrow", "Time", "A-hand thumb on the cheek arcs forward.", "A", ["Today", "Yesterday"]),
  s("Yesterday", "Time", "Y- or A-hand thumb moves back along the cheek.", "Y", ["Today", "Tomorrow"]),
  s("Now", "Time", "Bent or Y-hands, palms up, drop down together.", "Y", ["Today", "Later"]),
  s("Later", "Time", "L-hand on the palm, tilt the index finger forward.", "L", ["Now", "Wait"]),
  s("Time", "Time", "Index finger taps the back of the wrist (a watch).", "X", ["When", "Hour"]),
  s("Morning", "Time", "Flat arm rises from the crook of the other arm, like a sunrise.", "B", ["Night", "Afternoon"]),
  s("Night", "Time", "Bent hand drops over the other forearm, like sunset.", "B", ["Morning", "Sleep"]),
  s("Week", "Time", "Index finger slides across the open palm.", "D", ["Month", "Today"]),

  // Colors
  s("Red", "Colors", "Index finger brushes down the lips.", "D", ["Pink", "Blue"]),
  s("Blue", "Colors", "B-hand shakes or twists.", "B", ["Green", "Red"]),
  s("Green", "Colors", "G-hand shakes or twists.", "G", ["Blue", "Yellow"]),
  s("Yellow", "Colors", "Y-hand twists back and forth.", "Y", ["Green", "Orange"]),
  s("Black", "Colors", "Index finger slides across the forehead.", "D", ["White"]),
  s("White", "Colors", "Open hand on the chest pulls out into a flat-O.", "B", ["Black"]),
  s("Pink", "Colors", "P-hand middle finger brushes down the lips.", "P", ["Red"]),

  // Places
  s("Hospital", "Places", "H-hand draws a cross on the upper arm.", "H", ["Doctor", "Sick"]),
  s("Store", "Places", "Flat-O hands flick forward twice.", "O", ["Buy", "Money"]),
  s("Church", "Places", "C-hand taps the back of the other S-hand.", "C", ["Home"]),
  s("Bus", "Places", "B-hand in front of the other B-hand pulls back.", "B", ["Car"]),
  s("Restaurant", "Places", "R-hand touches one side of the mouth, then the other.", "R", ["Eat", "Food"]),

  // Actions
  s("Go", "Actions", "Index fingers point and arc forward.", "D", ["Come", "Leave"]),
  s("Come", "Actions", "Index fingers beckon in toward the body.", "D", ["Go"]),
  s("See", "Actions", "V-hand from the eyes moves forward.", "V", ["Look", "Watch"]),
  s("Look", "Actions", "V-hand points forward from the eyes and moves to the target.", "V", ["See"]),
  s("Give", "Actions", "Flat-O hand moves forward and opens.", "O", ["Take"]),
  s("Play", "Actions", "Y-hands shake from the wrists.", "Y", ["Fun"]),
  s("Sit", "Actions", "Bent H-fingers sit on the other H-fingers.", "H", ["Stand"]),
  s("Stand", "Actions", "V-fingers stand on the open palm.", "V", ["Sit"]),
  s("Think", "Actions", "Index finger touches the forehead.", "D", ["Know", "Understand"]),
  s("Call", "Actions", "Y-hand at the ear moves out (to phone someone).", "Y", ["Phone"]),

  // Animals
  s("Dog", "Animals", "Pat the thigh, then snap the fingers.", "B", ["Cat"]),
  s("Cat", "Animals", "F-hand pulls whiskers out from the cheek.", "F", ["Dog"]),
  s("Bird", "Animals", "G-hand at the mouth opens and closes like a beak.", "G", ["Animal"]),
  s("Fish", "Animals", "Flat hand swims forward with a wiggle.", "B", ["Water"]),

  // Emergency
  s("Emergency", "Emergency", "E-hand shakes side to side.", "E", ["Help", "Hospital"]),
  s("Doctor", "Emergency", "D- or M-hand taps the inside of the wrist (pulse).", "D", ["Hospital", "Sick"]),
  s("Hurt", "Emergency", "Index fingers point at each other and twist at the spot that hurts.", "D", ["Sick", "Help"]),
  s("Police", "Emergency", "C-hand taps the chest like a badge.", "C", ["Help", "Emergency"]),
  s("Fire", "Emergency", "Open hands wiggle the fingers upward like flames.", "B", ["Emergency"]),
  s("Medicine", "Emergency", "Middle finger circles in the open palm.", "B", ["Doctor", "Sick"]),
  s("Danger", "Emergency", "A-hand thumb brushes up the back of the other hand.", "A", ["Emergency", "Stop"])
];

const p = (word: string, category: string, description: string, hand?: string, related?: string[]): Sign => ({ word, category, description, hand, related, kind: "phrase" });

export const phrases: Sign[] = [
  p("How are you?", "Greetings", "HOW + YOU, with raised eyebrows.", "B", ["Fine", "How"]),
  p("Nice to meet you", "Greetings", "NICE + MEET + YOU.", "D", ["Meet", "Hello"]),
  p("What is your name?", "Greetings", "YOUR + NAME + WHAT, eyebrows lowered.", "H", ["Name", "What"]),
  p("My name is…", "Greetings", "MY + NAME + fingerspell your name.", "H", ["Name"]),
  p("I don't understand", "Daily Life", "UNDERSTAND with a head shake.", "S", ["Understand", "Again"]),
  p("Can you repeat that?", "Daily Life", "AGAIN + PLEASE.", "B", ["Again", "Please"]),
  p("Please sign slower", "Daily Life", "PLEASE + SIGN + SLOW.", "B", ["Sign language", "Please"]),
  p("I'm Deaf", "People", "Point to self + DEAF.", "D", ["Deaf", "Hearing"]),
  p("I'm learning sign language", "People", "ME + LEARN + SIGN.", "O", ["Learn", "Sign language"]),
  p("Please write it down", "Daily Life", "PLEASE + WRITE.", "O", ["Write", "Please"]),
  p("Where is the bathroom?", "Questions", "BATHROOM + WHERE, eyebrows lowered.", "T", ["Bathroom", "Where"]),
  p("I need help", "Emergency", "ME + NEED + HELP.", "A", ["Help", "Need"]),
  p("Call an interpreter", "Emergency", "CALL + INTERPRETER.", "Y", ["Interpreter", "Call"]),
  p("See you later", "Greetings", "SEE + LATER.", "V", ["Goodbye", "Later"]),
  p("Thank you very much", "Greetings", "THANK-YOU with both hands, stronger movement.", "B", ["Thank you"])
];

export const allSigns: Sign[] = [...signs, ...phrases];

export function findSign(word: string) {
  return allSigns.find((x) => x.word.toLowerCase() === word.toLowerCase());
}
