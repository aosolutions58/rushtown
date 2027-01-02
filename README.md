# Rushtown

Een 3D shooter in je browser. Speel met maximaal 8 spelers via een link; bots vullen aan tot 10.

- **Verover de vlag**: 5 tegen 5. Pak de vlag van de tegenstander en breng hem naar je eigen basis. Wie drie vlaggen binnenbrengt wint; gelijk na 5 minuten geeft een minuut verlenging.
- **Teamgevecht**: 5 tegen 5 in korte rondes. Wie valt, kijkt mee met zijn team en wacht op de volgende ronde. Het eerste team met 4 rondes wint.
- **Laatste over**: battle royale. Je begint met je eigen wapen. Blijf voor op de storm en houd als laatste stand.

## Spelen

| | Computer | Telefoon |
|---|---|---|
| Lopen | WASD of pijltjes | Links slepen |
| Rondkijken | Muis (klik eerst in het spel) | Rechts slepen |
| Schieten | Linkermuisknop | Rode knop, links of rechts |
| Inzoomen | Rechtermuisknop | Zoom |
| Springen en klimmen | Spatie, blijf doorlopen tegen de rand | Springknop, blijf doorlopen tegen de rand |
| Sprinten | Shift | Duw links iets verder, dan ren je vanzelf; de camera draait mee de bocht om |
| Bukken, of sliden tijdens sprinten | C (spring uit een slide om vaart te houden) | Slideknop: glijden als je loopt, bukken als je stilstaat |
| Wapen wisselen | Q, 1/2 of muiswiel | Tik op je wapen |
| Kist openen | E | Open kist |
| Herladen | R | Laad |
| Granaat gooien, vasthouden laat de lont al branden | G | Granaatknop |
| Mes | V | Mesknop, verschijnt vlak bij een tegenstander |

**Trucs**: duiken (bukken in de lucht), slide afbreken (nog eens bukken). Elk wapen heeft een eigen gewicht en een milde terugslag die pas bij lang doorschieten telt.

**Oefenbaan**: op tijd rennen, sliden, springen en 9 doelen raken. Elk gemist doel kost 2 seconden. Je beste tijd blijft op je apparaat staan en je kunt vrienden uitdagen met een link.

**Knappe acties** geven een naam in beeld en extra punten: kopschot, ver schot, uit de lucht, tijdens een slide, met je mes, met een granaat, snelle sniper, laatste kogel, op het nippertje, wraak, vlagdrager gestopt, reeks gestopt en dubbel tot vijfvoudig.

**Op rij** zonder zelf te sneuvelen: 3 geeft schild en een granaat, 5 geeft turbo (sneller rennen en herladen), 8 geeft langer turbo en een vol schild. Vanaf 5 ziet iedereen wie je bent. Na afloop zie je het moment van het potje terug; tik om het over te slaan.

Je verdient ervaring met uitschakelen, rondes winnen en potjes winnen. Hogere niveaus geven nieuwe hoeden. Dit wordt op je eigen toestel bewaard. Je kiest zelf met welk wapen je begint.

Onder **Online** zie je alle open kamers. Zet "Iedereen mag meedoen" uit voor een kamer die alleen via je link te vinden is. Op een telefoon speel je altijd liggend, ook als het scherm niet meedraait.

## De kaarten

- **Stad**: een kleurrijk kuststadje, de grootste kaart, met drie routes. De **boulevard** langs zee is lang en open met aan elke kant een hoge plek (sniper), de **markt** in het midden heeft kraampjes, kisten en fonteinen (ratelaar) en de **bazaar** loopt door smalle, overdekte gangen (shotgun). Tussen de routes zitten doorgangen.
- **Haven**: een kade met containers, een open loods in het midden en een schip met twee dekken. Via een kist spring je op een losse container.

Met de kaartknop in het menu kies je Stad, Haven of Wisselt (om en om). Wie de kamer maakt, kiest de kaart. De plattegronden staan als tekst bovenaan `game.js` (`STAD` en `HAVEN`): elk teken is een vak, dus je past een kaart aan door tekens te veranderen. Buit en storm liggen elk potje anders.

## Hoe het werkt

- `index.html`: de pagina en de vormgeving
- `game.js`: spelregels, bots, besturing en 3D-weergave
- `net.js`: de online verbinding
- `lib/`: three.js r128 en supabase-js 2.121.0 (beide MIT), en `geluid.js` met geluidsopnames (CC0, vrij te gebruiken)

Er is geen bouwstap: elke webserver kan de map tonen. Lokaal: `python3 -m http.server`.

Een speler in de kamer is de host en beslist over treffers en de storm. Valt die weg, dan neemt een ander het over. Supabase Realtime brengt spelers met elkaar in contact; daarna praten ze rechtstreeks via WebRTC. Lukt dat niet, dan loopt het verkeer op een laag tempo via Supabase. De sleutel in `net.js` is een publieke sleutel van een project zonder tabellen.

Spelers in dezelfde kamer kunnen technisch elkaars IP-adres zien, ook in een open kamer waar onbekenden binnenkomen. Wil je dat niet, maak dan een kamer zonder "Iedereen mag meedoen" en deel de link alleen met mensen die je vertrouwt.

## Geluid

Alle opnames zijn CC0 (vrij te gebruiken, naamsvermelding niet verplicht), met dank aan: *The Free Firearm Sound Library* (wapens), *Voiceover Pack: Fighter* van Kenney en *Voiceover Pack 40+ lines* met de stem van Jeffrey M. Smith (omroeper), *100 CC0 SFX #2* (klikken en treffers) en *Fantozzi's Footsteps* (voetstappen), allemaal via OpenGameArt.org. De overige geluiden en de muziek maakt het spel zelf.

## Texturen

De foto's van muren, straten, zand, hout, beton en staal in `lib/textuur.js` komen van Poly Haven (polyhaven.com) en zijn CC0: *plaster_stone_wall_01*, *sandstone_blocks_05*, *cobblestone_floor_08*, *coast_sand_01*, *weathered_brown_planks*, *concrete_floor_damaged_01*, *corrugated_iron_02*, *rusty_painted_metal* en *metal_plate*.
