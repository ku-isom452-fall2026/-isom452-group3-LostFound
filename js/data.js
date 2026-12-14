// Shared settings and sample reports
const storageKey = "kuLostFoundReports";
const noPhoto = "images/no-photo.svg";
const categories = ["Wallet", "ID Card", "Electronics", "Keychain", "Books", "Other"];

const sampleItems = [
  // Lost items
  {
    id: "black-wallet", type: "lost", name: "Black Wallet",
    category: "Wallet", location: "Library", date: "2026-10-14",
    description: "Black leather wallet with light stitching, last seen near the main " +
      "reading area in the library.",
    image: "images/black-wallet.jpg",
    alt: "Black leather wallet with light stitching"
  },
  {
    id: "student-id", type: "lost", name: "Student ID",
    category: "ID Card", location: "CBA, second floor", date: "2026-10-20",
    description: "Kuwait University student ID card last seen on the second floor of the " +
      "College of Business Administration.",
    image: "images/student-id.jpg",
    alt: "White and yellow Kuwait University student ID card"
  },
  {
    id: "laptop-charger", type: "lost", name: "Laptop Charger",
    category: "Electronics", location: "Cafeteria", date: "2026-10-22",
    description: "Black Lenovo laptop charger with a cable, left on a table in the cafeteria.",
    image: "images/laptop-charger.jpg",
    alt: "Black Lenovo laptop charger with its cable"
  },
  // Found items
  {
    id: "keychain", type: "found", name: "Silver Keychain",
    category: "Keychain", location: "College of Arts parking area", date: "2026-10-16",
    description: "Silver snap-hook keychain found near the student parking area.",
    image: "images/keychain.jpg",
    alt: "Silver metal snap-hook keychain"
  },
  {
    id: "blue-notebook", type: "found", name: "Blue Notebook",
    category: "Books", location: "Study hall", date: "2026-10-19",
    description: "Blue hardcover notebook with an elastic band, found on a desk in the study hall.",
    image: "images/blue-notebook.jpg",
    alt: "Blue hardcover notebook with an elastic band"
  },
  {
    id: "earbud-case", type: "found", name: "Earbud Case",
    category: "Electronics", location: "College of Science Building C", date: "2026-10-23",
    description: "White CMF charging case with one earbud inside, found near the entrance " +
      "to Building C.",
    image: "images/earbud-case.jpg",
    alt: "White earbud charging case with one earbud inside"
  }
];
