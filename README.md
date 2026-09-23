# Kirjasto

Yhteinen kirja-, levy- ja elokuvakirjasto kahdelle käyttäjälle. Excel-listan tilalle rakennettu PWA.

## Ominaisuudet

- Google-kirjautuminen, vain sallitut sähköpostit
- Jaettu kokoelma: kirjat, pokkarit, CD:t, DVD:t, Blu-rayt, manga ja sarjakuvat
- Haku, kategoriasuodatin ja puuttuvien nimikkeiden lista
- Nimikkeen lisäys, muokkaus ja satunnainen poiminta
- PWA-asennus puhelimeen tai tietokoneelle
- Täydennys Open Librarysta, MusicBrainzista ja TMDB:stä

## Teknologiat

- Next.js 16, React 19, TypeScript
- Chakra UI v3
- Firebase Authentication ja Firestore
- Cloud Build ja Cloud Run (`celssi`, europe-north1)

## Kehitys

```bash
npm install
cp .env.example .env
npm run dev
```

Excel-tuonti ja täydennys:

```bash
npm run import -- "/Users/laurimukkala/Dropbox/levykirjasto.xlsx"
```

Skripti jatkaa kesken jäänyttä tuontia ohittamalla jo kannassa olevat `category|raw`-parit.
