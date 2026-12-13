// Snapshot of the published path "Web od środka"; it is kept in code on purpose.
export const LANDING_PATH = {
  title: "Web od środka",
  chapters: [
    {
      "title": "Jak działa web",
      "rooms": [
        {
          "title": "Żądanie i odpowiedź HTTP",
          "about": "Metody, adresy i kody statusu",
          "difficulty": "EASY",
          "points": 50
        },
        {
          "title": "Nagłówki i ciasteczka",
          "about": "Co serwer mówi poza treścią strony",
          "difficulty": "EASY",
          "points": 50
        },
        {
          "title": "Kodowanie to nie szyfrowanie",
          "about": "Base64, URL i hex w praktyce",
          "difficulty": "EASY",
          "points": 50
        }
      ]
    },
    {
      "title": "Uwierzytelnianie i sesje",
      "rooms": [
        {
          "title": "Hasła i hashowanie",
          "about": "Jak serwer powinien przechowywać hasła",
          "difficulty": "EASY",
          "points": 50
        },
        {
          "title": "Sesja w ciasteczku",
          "about": "Atrybuty ciasteczek i podrabianie sesji",
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "JWT od środka",
          "about": "Budowa tokenu i typowe błędy",
          "difficulty": "MEDIUM",
          "points": 100
        }
      ]
    },
    {
      "title": "Wstrzyknięcia",
      "rooms": [
        {
          "title": "SQL Injection",
          "about": "Gdy dane stają się kodem SQL",
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "XSS",
          "about": "Obcy JavaScript na Twojej stronie",
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "Command Injection",
          "about": "Gdy aplikacja woła powłokę",
          "difficulty": "MEDIUM",
          "points": 100
        }
      ]
    },
    {
      "title": "Kontrola dostępu",
      "rooms": [
        {
          "title": "IDOR",
          "about": "Cudze dane o jeden numer dalej",
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "Path Traversal",
          "about": "Wyjście poza katalog z plikami",
          "difficulty": "HARD",
          "points": 150
        }
      ]
    },
    {
      "title": "Sprawdzian",
      "rooms": [
        {
          "title": "Audyt sklepu Bajtex",
          "about": "Łańcuch podatności, bez podpowiedzi",
          "difficulty": "HARD",
          "points": 150
        }
      ]
    }
  ],
};
