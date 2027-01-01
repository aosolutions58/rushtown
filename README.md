# Rushtown

Een 3D shooter in je browser. Speel met maximaal 8 spelers via een link; bots vullen aan tot 10.

- **Verover de vlag**: 5 tegen 5. Pak de vlag van de tegenstander en breng hem naar je eigen basis. Wie drie vlaggen binnenbrengt wint; gelijk na 5 minuten geeft een minuut verlenging.
- **Teamgevecht**: 5 tegen 5. Verover plein A en B en schakel tegenstanders uit. Na 3 seconden doe je weer mee, het eerste team met 60 punten wint (of de hoogste stand na 5 minuten).
- **Laatste over**: battle royale. Zoek een wapen, blijf voor op de storm en houd als laatste stand.

## Spelen

| | Computer | Telefoon |
|---|---|---|
| Lopen | WASD of pijltjes | Links slepen |
| Rondkijken | Muis (klik eerst in het spel) | Rechts slepen |
| Schieten | Linkermuisknop | Rode knop, links of rechts |
| Inzoomen | Rechtermuisknop | Zoom |
| Springen en klimmen | Spatie, blijf doorlopen tegen de rand | Springknop, blijf doorlopen tegen de rand |
| Sprinten | Shift | Links ver omhoog slepen, loslaten = blijven rennen |
| Bukken, of sliden tijdens sprinten | C (spring uit een slide om vaart te houden) | Bukknop |
| Wapen wisselen | Q, 1/2 of muiswiel | Tik op je wapen |
| Wapen pakken of kist openen | E | Pak / Open kist |
| Herladen | R | Laad |
| Granaat gooien | G | Granaatknop |
| Mes | V | Mesknop, verschijnt vlak bij een tegenstander |

Je verdient ervaring met uitschakelen, veroveren en winnen. Hogere niveaus geven nieuwe hoeden. Dit wordt op je eigen toestel bewaard. In teamspellen kies je zelf met welk wapen je begint.

Onder **Online** zie je alle open kamers. Zet "Iedereen mag meedoen" uit voor een kamer die alleen via je link te vinden is. Op een telefoon speel je altijd liggend, ook als het scherm niet meedraait.

## De map

Een vaste stad met twee pleinen (A en B), een midden, een lange laan, een korte hoge route en een tunnel. De plattegrond staat als tekst bovenaan `game.js` (`TOWN`): elk teken is een vak, dus je past de map aan door tekens te veranderen. Buit en storm liggen elk potje anders.

## Hoe het werkt

- `index.html`: de pagina en de vormgeving
- `game.js`: spelregels, bots, besturing en 3D-weergave
- `net.js`: de online verbinding
- `lib/`: three.js r128 en supabase-js 2.121.0 (beide MIT)

Er is geen bouwstap: elke webserver kan de map tonen. Lokaal: `python3 -m http.server`.

Een speler in de kamer is de host en beslist over treffers en de storm. Valt die weg, dan neemt een ander het over. Supabase Realtime brengt spelers met elkaar in contact; daarna praten ze rechtstreeks via WebRTC. Lukt dat niet, dan loopt het verkeer op een laag tempo via Supabase. De sleutel in `net.js` is een publieke sleutel van een project zonder tabellen.

Spelers in dezelfde kamer kunnen technisch elkaars IP-adres zien, ook in een open kamer waar onbekenden binnenkomen. Wil je dat niet, maak dan een kamer zonder "Iedereen mag meedoen" en deel de link alleen met mensen die je vertrouwt.
