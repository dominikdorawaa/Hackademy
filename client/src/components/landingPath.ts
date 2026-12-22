import { t } from '../i18n';
export const LANDING_PATH = {
  title: t('Web od środka'),
  chapters: [
    {
      "title": t('Jak działa web'),
      "rooms": [
        {
          "title": t('Żądanie i odpowiedź HTTP'),
          "about": t('Metody, adresy i kody statusu'),
          "difficulty": "EASY",
          "points": 50
        },
        {
          "title": t('Nagłówki i ciasteczka'),
          "about": t('Co serwer mówi poza treścią strony'),
          "difficulty": "EASY",
          "points": 50
        },
        {
          "title": t('Kodowanie to nie szyfrowanie'),
          "about": t('Base64, URL i hex w praktyce'),
          "difficulty": "EASY",
          "points": 50
        }
      ]
    },
    {
      "title": t('Uwierzytelnianie i sesje'),
      "rooms": [
        {
          "title": t('Hasła i hashowanie'),
          "about": t('Jak serwer powinien przechowywać hasła'),
          "difficulty": "EASY",
          "points": 50
        },
        {
          "title": t('Sesja w ciasteczku'),
          "about": t('Atrybuty ciasteczek i podrabianie sesji'),
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": t('JWT od środka'),
          "about": t('Budowa tokenu i typowe błędy'),
          "difficulty": "MEDIUM",
          "points": 100
        }
      ]
    },
    {
      "title": t('Wstrzyknięcia'),
      "rooms": [
        {
          "title": "SQL Injection",
          "about": t('Gdy dane stają się kodem SQL'),
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "XSS",
          "about": t('Obcy JavaScript na Twojej stronie'),
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "Command Injection",
          "about": t('Gdy aplikacja woła powłokę'),
          "difficulty": "MEDIUM",
          "points": 100
        }
      ]
    },
    {
      "title": t('Kontrola dostępu'),
      "rooms": [
        {
          "title": "IDOR",
          "about": t('Cudze dane o jeden numer dalej'),
          "difficulty": "MEDIUM",
          "points": 100
        },
        {
          "title": "Path Traversal",
          "about": t('Wyjście poza katalog z plikami'),
          "difficulty": "HARD",
          "points": 150
        }
      ]
    },
    {
      "title": t('Sprawdzian'),
      "rooms": [
        {
          "title": t('Audyt sklepu TechKram'),
          "about": t('Łańcuch podatności, bez podpowiedzi'),
          "difficulty": "HARD",
          "points": 150
        }
      ]
    }
  ],
};
