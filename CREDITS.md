# Credits

## Imagery (public domain, NASA)

NASA imagery is used as imagery only, with no NASA logo and no implied endorsement.

| Key | Credit | File | Source page | Accessed |
|---|---|---|---|---|
| day | NASA Earth Observatory, Blue Marble: Next Generation (June 2004, topography and bathymetry), Reto Stöckli | https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/june/world.topo.bathy.200406.3x5400x2700.jpg | https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/ | 2026-11-11 |
| night | NASA Earth Observatory, Black Marble 2016 (grayscale), Joshua Stevens / Miguel Román | https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg | https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/ | 2026-11-11 |
| bath | NASA Earth Observatory, Blue Marble: Next Generation bathymetry (GEBCO_08), used only to derive a land/water mask | https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bathymetry/gebco_08_rev_bath_5400x2700.jpg | https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/ | 2026-11-11 |
| moon | NASA Scientific Visualization Studio, CGI Moon Kit (LRO colour), Ernie Wright | https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg | https://svs.gsfc.nasa.gov/4720 | 2026-11-11 |

## Derived files (built by `scripts/fetch-textures.ts` with ffmpeg)

| File | From | Size | Filter | WebP quality |
|---|---|---|---|---|
| earth-day-high.webp | day | 4096×2048 | — | q80 |
| earth-day-low.webp | day | 2048×1024 | — | q78 |
| earth-night-high.webp | night | 4096×2048 | format=gray | q75 |
| earth-night-low.webp | night | 2048×1024 | format=gray | q72 |
| earth-water-high.webp | bath | 2048×1024 | format=gray,lut=y='if(gte(val,250),0,255)',gblur=sigma=1.2 | q70 |
| earth-water-low.webp | bath | 1024×512 | format=gray,lut=y='if(gte(val,250),0,255)',gblur=sigma=0.8 | q70 |
| moon.webp | moon | 1024×512 | — | q78 |

Clouds are generated procedurally in the shader (no cloud texture).

## City photographs (Wikimedia Commons, stand-ins)

Stand-ins until the client supplies its own photographs of each city team at work. Files in `public/assets/img/`, fetched and resized by the taste skill (`photos.mjs`) on 2026-11-16.

| City | Author | Licence | Source |
|---|---|---|---|
| Mexico City | Juan Carlos Fonseca Mata | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Metro_de_la_Ciudad_de_M%C3%A9xico_23_07.jpg |
| Toronto | Transportfan70 | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:TTC_streetcar_Lake_Shore_Blvd.jpg |
| New York | Fixomatic | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Snow_on_a_stoop.JPG |
| London | Au Morandarte | CC BY-SA 2.0 | https://commons.wikimedia.org/wiki/File:London_Underground_C_Stock_5516_on_District_Line,_Ealing_Common_(13953435968).jpg |
| Lagos | Yellowcrunchy | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Balogun_Market,_Lagos_Island.jpg |
| Nairobi | Victor Njue | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Nairobi_Kenya_Transport_Bicycle_Matatu_Rainy_day.jpg |
| Dubai | Phil6007 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Abras_in_Dubai_Creek!.jpg |
| Mumbai | Everhard van Eimeren | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Mumbai_Suburban_Railway_passengers_hanging_off_doors_Mumbai_India_17Aug2006.jpg |

## Open-source dependencies

| Package | Licence |
|---|---|
| three | MIT |
| gsap | GSAP Standard "no charge" licence (free for commercial use since 3.13) |
| vite | MIT |
| @fontsource/newsreader | SIL OFL 1.1 (font) / MIT (package) |
| @fontsource/hanken-grotesk | SIL OFL 1.1 (font) / MIT (package) |
