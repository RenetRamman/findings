# Recruitment assignment

Source: recruitment instructions supplied by the applicant. Estonian wording retained below; the personal unlocking code is deliberately omitted. The recruitment page also includes application encouragement and links to the application portal, which are not implementation requirements.

## Kasutajalugu

Analüütikud koguvad uurimiste käigus erinevaid leide: domeen, IP-aadress, e-posti aadress, kasutajanimi, pseudonüüm või krüptorahakott. Igal leiul on allikas, ajatempel, märkmed ja juhtum, mille juurde see kuulub. Sinu ülesanne on väike veebirakendus, millega analüütik saab leide otsida ja sirvida. Lisaks sellele MCP liides.

## Andmestik

findings.json: umbes 1000 artefakti, mis on kogutud mitmest allikast ja tööriistast. Andmed ei ole korrastatud kujul.

findings.json (1032 kirjet)

## Mida teha?

### 1. Backend (Node.js; mis tahes raamistikuga või ilma)

- Laadi json ja tee need vabatekstiga otsitavaks nii olemi (entity) kui ka märkmete järgi. Kuidas sa andmeid hoiad ja otsid, on sinu otsustada. Põhjenda oma valikut.
- HTTP API, mida kasutajaliides kasutab artefaktide otsimiseks. Soovi korral võid juurde lisada erinevaid filtreid, ja küsida ühte atrefakti selle id järgi.
- Analüütikud otsivad eesti ja inglise keeles.

### 2. MCP liides

MCP tööriistad:

- search_findings (vabatekstiline päring, valikulised filtrid)
- get_finding (id järgi)
- list_cases

Kasuta Streamable HTTP ja serveeri /mcp otspunktil, järgides MCP spetsifikatsiooni versiooni 2026-07-28.

https://modelcontextprotocol.io/specification/2026-07-28

### 3. Kasutajaliides

- Otsingukast ja tulemuste loend, kus otsingule vastav tekst on esile tõstetud, ning filter tüübi järgi.
- Ühe artefakti detailvaade koos lingiga selle allikale.
- Liides ei pea olema ilus. See peab olema kasutatav ja korrektne.

### 4. Rakenduse jooksutamine

Lahendus peab jooksma Podmaniga.

## Mida meile saata

Kandideerimisavalduse märkuste lahtrisse lisa link enda avalikule Git-repositooriumile (nii saame pilgu peale visata ka sinu teistele tegemistele) ning lisa enda avamiskood, mille leiad allpool.

Palun ära kasuta (squash)i. Tahame näha, kuidas töö kulges.

Repositooriumis peab olema README.md, mis sisaldab endas:

- kuidas projekt üles seada ja käivitada
- selgitab sinu arhitektuuriotsuseid
- toob välja eeldused ja kompromissid, kuidas jsonis olevaid andmeid käitlesid

## Reeglid

- AI-tööriistad on lubatud.
- Ülesandes ja andmetes on teadlikult jäetud ebaselgusi ja puudujääke. Nende märkamine ja dokumenteerimine on ülesande osa.

## Interpretation (planning, not additional requirements)

Type filtering is required in the UI even though extra REST filters are described as optional. A detail endpoint is a practical way to serve the detail view. Cross-language translation, stemming, fuzzy matching, authentication, editing and persistence are not explicitly requested. Discuss assumptions and document the chosen behavior.
