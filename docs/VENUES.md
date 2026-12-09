# Seed venue directory

117 venues across the five categories, loaded by `python manage.py load_venues` from `backend/data/venues.json`.

**Where this came from:** you asked for the top 50 from "best of" searches in each category. Published lists are much shorter than 50 (Time Out's live-music list has 24, most comedy lists have under 10), so this combines those roundups (Time Out Boston, Boston Magazine's Best of Boston, CBS Boston, Berklee, Boston.com, The Boston Calendar) with well-known venues they left out, all inside the 50-mile area. **Nothing here is verified:** addresses and websites should be checked before you write a scraper for a venue. Coordinates are ZIP-code centroids until you run `python manage.py geocode_venues`.

**Tiers:** 1 = suggested first scraping targets (26), 2 = next wave, 3 = directory only for now. For the PoC, start with Ticketmaster (one integration covers many of the big rooms) plus 5–10 tier-1 venue sites, rather than all 117.

Aggregators that cover many venues at once: **Ticketmaster Discovery API** (free key, 5,000 calls/day by default) and **The Boston Calendar** (markets, festivals like the Brighton Bazaar, trivia and community events).

## Live music (43 primary)

| Venue | City | Also hosts | Tier | Website |
|---|---|---|---|---|
| Brighton Music Hall | Allston, MA | - | 1 | https://www.crossroadspresents.com/pages/brighton-music-hall |
| Club Passim | Cambridge, MA | - | 1 | https://www.passim.org |
| House of Blues Boston | Boston, MA | - | 1 | https://www.houseofblues.com/boston |
| MGM Music Hall at Fenway | Boston, MA | Stand-up | 1 | https://www.mgmmusichall.com |
| Paradise Rock Club | Boston, MA | - | 1 | https://www.crossroadspresents.com/pages/paradise-rock-club |
| Roadrunner | Brighton, MA | Social | 1 | https://www.roadrunnerboston.com |
| The Middle East (Upstairs / Downstairs / ZuZu) | Cambridge, MA | - | 1 | https://www.mideastoffers.com |
| The Sinclair | Cambridge, MA | - | 1 | https://www.sinclaircambridge.com |
| Agganis Arena | Boston, MA | - | 2 | https://www.agganisarena.com |
| Berklee Performance Center | Boston, MA | - | 2 | https://www.berklee.edu/bpc |
| Big Night Live | Boston, MA | - | 2 | https://bignightlive.com |
| Chevalier Theatre | Medford, MA | Stand-up | 2 | https://www.chevaliertheatre.com |
| City Winery Boston | Boston, MA | Stand-up | 2 | https://citywinery.com/boston |
| Crystal Ballroom | Somerville, MA | - | 2 | https://www.crystalballroomboston.com |
| Leader Bank Pavilion | Boston, MA | - | 2 | https://www.leaderbankpavilion.com |
| Orpheum Theatre | Boston, MA | Stand-up | 2 | https://www.crossroadspresents.com/pages/orpheum-theatre |
| Royale | Boston, MA | - | 2 | https://royaleboston.com |
| Scullers Jazz Club | Boston, MA | - | 2 | https://www.scullersjazz.com |
| Sonia | Cambridge, MA | - | 2 | https://www.soniacambridge.com |
| Symphony Hall | Boston, MA | - | 2 | https://www.bso.org |
| TD Garden | Boston, MA | Stand-up | 2 | https://www.tdgarden.com |
| The Cabot | Beverly, MA | Movies, Stand-up | 2 | https://thecabot.org |
| The Hanover Theatre | Worcester, MA | Plays, Stand-up | 2 | https://thehanovertheatre.org |
| The Rockwell | Somerville, MA | Stand-up, Plays | 2 | https://therockwell.org |
| Wally's Cafe Jazz Club | Boston, MA | - | 2 | https://www.wallyscafe.com |
| Xfinity Center | Mansfield, MA | - | 2 | https://www.livenation.com/venue/KovZpZAEkkIA/xfinity-center-events |
| Atwood's Tavern | Cambridge, MA | - | 3 | https://www.atwoodstavern.com |
| Blue Ocean Music Hall | Salisbury, MA | Stand-up | 3 | https://www.blueoceanhall.com |
| Groton Hill Music Center | Groton, MA | - | 3 | https://www.grotonhill.org |
| Hampton Beach Casino Ballroom | Hampton, NH | Stand-up | 3 | https://www.casinoballroom.com |
| Lowell Memorial Auditorium | Lowell, MA | Stand-up | 3 | https://www.lowellauditorium.com |
| Midway Cafe | Jamaica Plain, MA | Social | 3 | https://www.midwaycafe.com |
| NEC Jordan Hall | Boston, MA | - | 3 | https://necmusic.edu/concerts |
| Narrows Center for the Arts | Fall River, MA | - | 3 | https://www.narrowscenter.org |
| O'Brien's Pub | Allston, MA | - | 3 | https://www.obrienspubboston.com |
| South Shore Music Circus | Cohasset, MA | Stand-up | 3 | https://www.themusiccircus.org |
| The Burren | Somerville, MA | Stand-up, Social | 3 | https://www.burren.com |
| The Cantab Lounge | Cambridge, MA | Stand-up | 3 | https://www.cantab-lounge.com |
| The Lilypad | Cambridge, MA | Stand-up | 3 | https://www.lilypadinman.com |
| The Palladium | Worcester, MA | - | 3 | https://www.thepalladium.net |
| The Red Room @ Cafe 939 (Berklee) | Boston, MA | - | 3 | https://www.berklee.edu/events |
| Toad | Cambridge, MA | - | 3 | https://www.toadcambridge.com |
| Tupelo Music Hall | Derry, NH | Stand-up | 3 | https://www.tupelohall.com |

## Movies (20 primary)

| Venue | City | Also hosts | Tier | Website |
|---|---|---|---|---|
| Brattle Theatre | Cambridge, MA | - | 1 | https://www.brattlefilm.org |
| Coolidge Corner Theatre | Brookline, MA | - | 1 | https://coolidge.org |
| Somerville Theatre | Somerville, MA | Live music | 1 | https://www.somervilletheatre.com |
| Alamo Drafthouse Seaport | Boston, MA | - | 2 | https://drafthouse.com/boston |
| Capitol Theatre | Arlington, MA | - | 2 | https://www.somervilletheatre.com/capitol-theatre |
| Harvard Film Archive | Cambridge, MA | - | 2 | https://harvardfilmarchive.org |
| Landmark Kendall Square Cinema | Cambridge, MA | - | 2 | https://www.landmarktheatres.com/boston/kendall-square-cinema |
| West Newton Cinema | West Newton, MA | - | 2 | https://www.westnewtoncinema.com |
| AMC Assembly Row 12 | Somerville, MA | - | 3 | https://www.amctheatres.com |
| AMC Boston Common 19 | Boston, MA | - | 3 | https://www.amctheatres.com |
| Apple Cinemas Cambridge | Cambridge, MA | - | 3 | https://applecinemas.com |
| Belmont World Film / Studio Cinema | Belmont, MA | - | 3 | https://www.studiocinema.com |
| CinemaSalem | Salem, MA | - | 3 | https://www.cinemasalem.com |
| Dedham Community Theatre | Dedham, MA | - | 3 | https://www.dedhamcommunitytheatre.com |
| Lexington Venue | Lexington, MA | - | 3 | https://www.lexingtonvenue.com |
| Loring Hall Cinema | Hingham, MA | - | 3 | https://www.loringhall.com |
| MFA Boston Film Program | Boston, MA | - | 3 | https://www.mfa.org/programs/film |
| Regal Fenway | Boston, MA | - | 3 | https://www.regmovies.com |
| Showcase Cinema de Lux Legacy Place | Dedham, MA | - | 3 | https://www.showcasecinemas.com |
| The Luna Theater | Lowell, MA | - | 3 | https://www.lunatheater.com |

## Plays (25 primary)

| Venue | City | Also hosts | Tier | Website |
|---|---|---|---|---|
| American Repertory Theater (Loeb Drama Center) | Cambridge, MA | - | 1 | https://americanrepertorytheater.org |
| Boch Center Wang Theatre | Boston, MA | Live music, Stand-up | 1 | https://www.bochcenter.org |
| Citizens Bank Opera House | Boston, MA | - | 1 | https://boston.broadway.com |
| Emerson Colonial Theatre | Boston, MA | - | 1 | https://www.emersoncolonialtheatre.com |
| Huntington Theatre | Boston, MA | - | 1 | https://www.huntingtontheatre.org |
| Lyric Stage Boston | Boston, MA | - | 1 | https://www.lyricstage.com |
| Boch Center Shubert Theatre | Boston, MA | Stand-up | 2 | https://www.bochcenter.org |
| Calderwood Pavilion at the BCA (SpeakEasy Stage, Company One) | Boston, MA | - | 2 | https://www.speakeasystage.com |
| Central Square Theater | Cambridge, MA | - | 2 | https://www.centralsquaretheater.org |
| Emerson Cutler Majestic Theatre | Boston, MA | - | 2 | https://artsemerson.org |
| Emerson Paramount Center (ArtsEmerson) | Boston, MA | Movies | 2 | https://artsemerson.org |
| Greater Boston Stage Company | Stoneham, MA | - | 2 | https://www.greaterbostonstage.org |
| North Shore Music Theatre | Beverly, MA | Live music | 2 | https://www.nsmt.org |
| Boston Playwrights' Theatre | Boston, MA | - | 3 | https://www.bu.edu/bpt |
| Gloucester Stage Company | Gloucester, MA | - | 3 | https://www.gloucesterstage.com |
| Merrimack Repertory Theatre | Lowell, MA | - | 3 | https://www.mrt.org |
| Palace Theatre | Manchester, NH | - | 3 | https://www.palacetheatre.org |
| Providence Performing Arts Center | Providence, RI | Live music | 3 | https://www.ppacri.org |
| Reagle Music Theatre | Waltham, MA | - | 3 | https://www.reaglemusictheatre.org |
| Sanders Theatre | Cambridge, MA | Live music | 3 | https://memhall.fas.harvard.edu |
| Spire Center for Performing Arts | Plymouth, MA | Live music | 3 | https://www.spirecenter.org |
| The Footlight Club | Jamaica Plain, MA | - | 3 | https://www.footlight.org |
| The Umbrella Arts Center | Concord, MA | - | 3 | https://www.theumbrellaarts.org |
| Trinity Repertory Company | Providence, RI | - | 3 | https://www.trinityrep.com |
| Wheelock Family Theatre | Boston, MA | - | 3 | https://www.bu.edu/wheelockfamilytheatre |

## Stand-up (9 primary)

| Venue | City | Also hosts | Tier | Website |
|---|---|---|---|---|
| Improv Asylum | Boston, MA | - | 1 | https://www.improvasylum.com |
| Laugh Boston | Boston, MA | - | 1 | https://www.laughboston.com |
| The Comedy Studio | Somerville, MA | - | 1 | https://www.thecomedystudio.com |
| The Wilbur | Boston, MA | Live music | 1 | https://www.thewilbur.com |
| Dick's Beantown Comedy Vault | Boston, MA | - | 2 | https://www.dickdoherty.com |
| ImprovBoston | Cambridge, MA | - | 2 | https://improvboston.com |
| Nick's Comedy Stop | Boston, MA | - | 2 | https://www.nickscomedystop.com |
| Giggles Comedy Club | Saugus, MA | - | 3 | https://www.gigglescomedyclub.com |
| Off Cabot Comedy & Events | Beverly, MA | Live music | 3 | https://www.offcabot.org |

## Social (20 primary)

| Venue | City | Also hosts | Tier | Website |
|---|---|---|---|---|
| Aeronaut Brewing Co. | Somerville, MA | Live music | 1 | https://www.aeronautbrewing.com |
| Bow Market | Somerville, MA | - | 1 | https://www.bowmarketsomerville.com |
| SoWa Open Market | Boston, MA | - | 1 | https://www.sowaboston.com |
| The Brighton Bazaar @ Brighton Elks Lodge | Brighton, MA | - | 1 | https://www.thebostoncalendar.com/events?q=brighton+bazaar |
| The Charles River Speedway | Brighton, MA | Live music | 1 | https://www.charlesriverspeedway.com |
| Arts at the Armory | Somerville, MA | Live music, Stand-up | 2 | https://artsatthearmory.org |
| Boston Public Market | Boston, MA | - | 2 | https://bostonpublicmarket.org |
| City Hall Plaza | Boston, MA | Live music | 2 | https://www.boston.gov/departments/city-hall-plaza |
| Faneuil Hall Marketplace | Boston, MA | - | 2 | https://faneuilhallmarketplace.com |
| Knight Moves Board Game Cafe | Brookline, MA | - | 2 | https://www.knightmovescafe.com |
| Lamplighter Brewing Co. | Cambridge, MA | - | 2 | https://www.lamplighterbrewing.com |
| Night Shift Brewing | Everett, MA | - | 2 | https://nightshiftbrewing.com |
| Remnant Brewing | Somerville, MA | - | 2 | https://www.remnantbrewing.com |
| Time Out Market Boston | Boston, MA | - | 2 | https://www.timeoutmarket.com/boston |
| Bit Bar | Salem, MA | - | 3 | https://www.bitbarsalem.com |
| Club Cafe | Boston, MA | - | 3 | https://www.clubcafe.com |
| Jacques Cabaret | Boston, MA | Stand-up | 3 | https://www.jacquescabaret.com |
| Kings Dining & Entertainment (Back Bay) | Boston, MA | - | 3 | https://www.kings-de.com |
| Samuel Adams Downtown Boston Taproom | Boston, MA | - | 3 | https://www.samueladams.com |
| The Blarney Stone | Dorchester, MA | - | 3 | https://www.blarneystoneboston.com |
