import type { CatalogTranslation } from "@/lib/catalog-i18n";
import { eventosCeutaEn } from "./ceuta-eventos";

/**
 * Textos en inglés del catálogo de Ceuta. Los nombres propios (Murallas Reales, Monte Hacho…) no se traducen.
 * Mismo aviso que en ceuta.ts: son borradores por revisar con gente de Ceuta.
 */
export const ceutaEn: CatalogTranslation = {
  places: {
    baharat: {
      summary: "Family shop selling coffee, tea and spices by weight in the centre.",
      description:
        "It opened in January 2021. Its name means \"spice mix\" in Arabic and it stocks about 50 of them, plus 25 teas, 6 coffees, 19 honeys, nuts and flours. Everything is sold loose, by weight.",
      howTo: "In the centre, at the end of Calle Real. [PENDING: confirm address and opening hours with the shop]",
      more: "It's a family business. They used to have a warehouse in the Tarajal industrial estate, which closed when the border closed, and they took the plunge with a shop in the centre.\n\nThe spices come from Kif-Kif, in Melilla, which has been grinding them since 1905. The décor has old brass and copper mortars and wicker baskets, and they are working to get rid of plastic packaging.",
      perk: "10% off your purchase",
      perkConditions: "[PENDING: confirm with the shop]",
    },
    "murallas-reales": {
      summary: "A fortress with a navigable moat that crosses the city from sea to sea.",
      description:
        "Arabs, Portuguese and Spaniards built it over the centuries. The San Felipe moat joins the two bays and you can paddle it by kayak. Inside there is a permanent show of the painter Mariano Bertuchi and, in summer, open-air concerts.",
      tip: "Go at sunset and look at it from the bridge. Then have a Moroccan mint tea in the centre.",
      howTo: "3 minutes' walk from Plaza de África and 10 from the ferry terminal.",
      photoAlt: "The moat of the Royal Walls, with water between the stone walls",
      more: "The oldest part dates from the year 962, though there were defences here since at least the 5th century. The Portuguese, who took Ceuta in 1415, started the walls you see today around 1540.\n\nAt either end there are two big bastions: La Coraza and La Bandera. The moat is filled with seawater, which is why you can sail it. The walls held out in the long siege that began in 1694 and wasn't lifted until 1720.\n\nThey have been a listed heritage site since 1985 and in 2007 were shortlisted for the 12 Treasures of Spain.",
    },
    "plaza-de-africa": {
      summary: "Ceuta's main square, between the cathedral and the sanctuary.",
      description:
        "Around it you have the cathedral, the sanctuary of the patron saint, the Assembly Palace (the town hall) and the Military Headquarters. In the middle, the monument to the fallen.",
      howTo: "It's the centre of everything. 11 minutes' walk from the ferry terminal.",
      photoAlt: "Street lamp and gardens in Plaza de África with buildings behind",
      more: "The monolith in the middle remembers the Spanish soldiers who died in the African War (1859-1860). It's made of stone, neo-Gothic, 13 metres tall, and was unveiled on 4 May 1895. Underneath there's a crypt with the remains of some of those soldiers, but it can't be visited.",
    },
    "santuario-de-africa": {
      summary: "The sanctuary of Ceuta's patron saint, Our Lady of Africa.",
      description:
        "A baroque church with three naves on Plaza de África. Our Lady of Africa is the city's patron saint and people of other faiths visit her too. Her big day is 5 August.",
      howTo: "On Plaza de África, 11 minutes' walk from the ferry terminal.",
      photoAlt: "Yellow and white front of the sanctuary of Our Lady of Africa",
      more: "The image of the Virgin arrived in Ceuta in 1418. It was sent by Prince Henry the Navigator of Portugal, with a letter: «I send you an image of the Virgin Mary, very dear to me».\n\nIn 1425 a small chapel was built to keep it. Today's sanctuary came out of the mid-18th-century works. Tradition gives her the titles of «Perpetual Mayor» and «Governor» of the city.",
    },
    catedral: {
      summary: "A cathedral built on the site of the old main mosque.",
      description: "Work began in 1686 and it took about 40 years to be consecrated. Saint Daniel, the city's patron, is venerated here.",
      howTo: "On Plaza de África, next to the sanctuary.",
      photoAlt: "Front of the Cathedral of the Assumption",
      more: "Before the cathedral there was an Eastern Roman church here, and then the Great Mosque, enlarged several times. After the Portuguese conquest of 1415 the mosque became a church. By the late 17th century it was in ruins and a new one was built.\n\nIt was designed by Juan de Ochoa and mixes Baroque, Neoclassical and Renaissance. Inside there's a Baroque altarpiece, frescoes by Miguel Bernardini and a 15th-century Virgin brought from Portugal. The cathedral museum is next door.",
    },
    "museo-del-revellin": {
      summary: "Temporary exhibitions all year round on Paseo del Revellín. The perfect plan if it rains.",
      description: "It's the home of the Museum of Ceuta. Step outside and you're on the street of tapas and shops.",
      howTo: "On Paseo del Revellín, 8 minutes' walk from Plaza de África.",
      photoAlt: "White museum building with arches on the front",
      more: "The building dates from 1900 and was a military pavilion of the Revellín barracks. It was renovated in 1989, the same year it became a listed heritage site. The museum moved in in 1994, when its old home got too small.\n\nThe Museum of Ceuta opened on 13 October 1971 as the Municipal Archaeology Room. Today this building holds temporary shows. The permanent collection, from prehistory to the Middle Ages, is at the Late Roman Basilica.",
    },
    "basilica-tardorromana": {
      summary: "An underground museum with the remains of a basilica more than 1,500 years old.",
      description:
        "The basilica dates from the late 4th or early 5th century. You'll also see an old necropolis, an area where fish was salted, and a walk through the city's history.",
      howTo: "4 minutes' walk from Plaza de África, towards the Revellín.",
      photoAlt: "Remains of walls and tombs of the basilica under a roof",
      more: "The basilica had a single rectangular hall and two side aisles. The museum walks through Ceuta's history from prehistory to the Islamic period.\n\nOne room explains the fish-salting factories, the area's first business in Roman times. Another, the necropolis, shows a Roman sarcophagus and several tombs.",
    },
    "plaza-de-la-constitucion": {
      summary: "Locals call it «El Puente». Here you'll find a giant Hercules, the Trujillo building and the Central Market.",
      description:
        "The nickname comes from the old Almina Bridge over the dry moat. The Hercules is by Ginés Serrán (2007) and is about 7 metres tall. There's another one on the Poniente pier, by the port.",
      tip: "Drop into the Central Market next door: the spice stalls smell like Ceuta.",
      howTo: "6 minutes' walk from Plaza de África, heading towards the Revellín.",
      photoAlt: "White statues on a promenade with palm trees in Plaza de la Constitución",
    },
    "casa-de-los-dragones": {
      summary: "Dragons on the roof keeping watch over Plaza de los Reyes.",
      description: "A building designed by José María Cortina Pérez. The dragons on the roof give it its name.",
      tip: "Look at it from the other side of the square to get the whole dragons in your photo.",
      howTo: "On Plaza de los Reyes, 12 minutes' walk from Plaza de África.",
      photoAlt: "Building with black dragons on the corners of the roof",
      more: "Work started in 1897 and finished in 1905. Its architect, José María Cortina Pérez from Valencia, built it in an eclectic style.\n\nThe original dragons were taken down in 1925 and lost. The four you see now went up in November 2006 and were designed by Antonio Romero Vallejo.",
    },
    "banos-arabes": {
      summary: "A 12th-13th century hammam with its cold, warm and hot rooms.",
      description:
        "They're on Plaza de la Paz. You can make out the entrance courtyard, the three bathing rooms and the service area, with the oven, the boiler and the woodshed.",
      tip: "Opening hours are short: check them before you go.",
      howTo: "On Plaza de la Paz, 15 minutes' walk from Plaza de África.",
      photoAlt: "Vaulted room of the baths with brick arches",
      more: "Back then they were called a hammam. People came to wash, but also to purify themselves before prayer and to chat with the neighbours: it was a place to meet and relax.\n\nThe bath went in order: from the cold room to the warm one and then to the hot one, the most complex of the three.",
    },
    "sinagoga-bet-el": {
      summary: "Ceuta's synagogue, on Calle Sargento Coriat. Visits by appointment.",
      description: "Built in 1971 by joining three smaller synagogues. Its big celebration is Hanukkah, eight days in December.",
      tip: "It's a place of worship: if you want to see inside, book first.",
      howTo: "Calle Sargento Coriat, 15 minutes' walk from Plaza de África.",
      photoAlt: "Light-coloured front of the synagogue on a corner",
      more: "The prayer hall holds the ark, where the Torah scrolls are kept, and the bimah, where they are read from. Men and women pray separately.\n\nHanukkah starts by lighting a nine-branch hanukkiah together with representatives of the four cultures. Then come doughnuts with hot chocolate and latkes, small potato pancakes. Surnames like Alfón, Bentolila, Chocrón, Gabizón or Benhamú are still common in Ceuta.",
    },
    "templo-hindu": {
      summary: "A Rajasthani-style temple with a wooden interior, on Calle Echegaray.",
      description:
        "It was built in 2007. At Diwali, the festival of light (October or November), the centre lights up. Holi and a procession for Ganesha that ends in the sea are celebrated too.",
      tip: "It's a place of worship: go in quietly and ask before taking photos.",
      howTo: "Calle Echegaray, 16 minutes' walk from Plaza de África.",
      photoAlt: "Pink front of the Hindu temple with a green gate",
      more: "The front is pink granite carved in Málaga. Inside there are marble figures of Ganesha and Durga.\n\nThe first Hindus, from the Sindh region, arrived in the late 19th century from Gibraltar and Tangier. Many more came in 1947, after Indian independence. In 2019 about 700 lived in Ceuta, out of some 30,000 in all of Spain.\n\nIn the procession for Ganesha's birth, the group stops at the sanctuary of Our Lady of Africa and at the Cristo del Puente shrine. At the end it goes out by boat to leave a clay figure of the god in the sea.",
    },
    "fortaleza-del-hacho": {
      summary: "The highest point of the Almina peninsula, with the Strait at your feet.",
      description: "From Monte Hacho you get views over all of Ceuta and the Strait of Gibraltar.",
      howTo: "At the top of Monte Hacho, about 2.5 km from Plaza de África. Go up by car or taxi, or walk if you like hills.",
      photoAlt: "The fortress on the green top of Monte Hacho",
      more: "Monte Hacho is 204 metres high. Some say it's one of the Pillars of Hercules, the African one, facing the Rock of Gibraltar. The other candidate is Jebel Musa, in Morocco.\n\nThe fortress was started by the Byzantines and extended by Arabs, Portuguese and Spaniards. Today the army uses it, so you see it from outside.",
    },
    "ermita-de-san-antonio": {
      summary: "A hermitage and viewpoint. Every 13 June it fills up for the pilgrimage.",
      description:
        "From the esplanade you can see the whole city. On 13 June, a local holiday, there's a mass, a procession through the pine woods and blessed bread rolls for everyone.",
      howTo: "On Monte Hacho, about 2.4 km from Plaza de África. Best by car or taxi.",
      photoAlt: "The white San Antonio hermitage among pine trees",
      more: "The Portuguese built it in the 17th century. In the 1960s it was renovated and almost completely rebuilt.",
    },
    "castillo-del-desnarigado": {
      summary: "A 17th-century castle by the sea, with a military museum and views of the south bay.",
      description: "Inside there are rooms about the Engineers, Cavalry and Artillery.",
      howTo: "On the eastern tip of Monte Hacho, about 3 km from Plaza de África. Best by car or taxi.",
      photoAlt: "Monte Hacho coastline with the castle and lighthouse in the distance",
      more: "The name comes from a Berber pirate called «the Noseless», who sailed these coasts around 1417. They say he had no nose, though nobody really knows why.\n\nToday's castle is from the 19th century, built on a 17th-century fort. It was restored in 1984 and is now the Military History Museum, with six rooms.",
    },
    "faro-de-punta-almina": {
      summary: "The lighthouse on the eastern tip. Africa on one side, Europe on the other.",
      howTo: "On the eastern tip of Monte Hacho, about 3.5 km from Plaza de África. Best by car or taxi.",
      photoAlt: "White Punta Almina lighthouse among the bushes",
      more: "The tower was built in 1851 and the lighthouse was first lit on 1 December 1855. It's 16 metres tall, but because it sits high on the hill its light shines from about 148 metres above the sea and reaches 22 nautical miles.\n\nIt cost 462,000 reales, partly paid by the Dukes of Montpensier, who pushed for it.",
    },
    "playa-del-sarchal": {
      summary: "A pebble cove at the foot of Monte Hacho, on the south bay.",
      howTo: "Down the south side of Monte Hacho, about 25 minutes' walk from Plaza de África.",
      photoAlt: "Rocky cove with blue water seen from above",
    },
    "estacion-maritima": {
      summary: "Where it all starts if you arrive by ferry.",
      description: "Arriving by sea, you're greeted by the Hercules on the Poniente pier, by Ginés Serrán, pushing the pillars apart.",
      howTo: "Plaza de África is 11 minutes' walk away: follow the coast east.",
      photoAlt: "Avenue with palm trees by the port and the Hercules sculpture",
      more: "Ceuta's name comes from the Latin «Septem Fratres», the seven brothers, after the seven hills around the city. It became Septem, then Sebta and finally Ceuta.\n\nPeople from Ceuta are nicknamed caballas, like the fish (mackerel). And look at the city flag: it's the same as Lisbon's, a reminder of the Portuguese centuries.",
    },
    "parque-maritimo": {
      summary: "Saltwater pools next to the city walls.",
      description: "Designed by César Manrique: seawater pools, palm trees, waterfalls and sun loungers facing the Mediterranean.",
      howTo: "12 minutes' walk from Plaza de África, on the north bay side.",
      photoAlt: "Pools and palm trees of the Parque Marítimo by the sea",
      more: "It covers about 56,000 square metres and has three saltwater lakes filtered straight from the sea. In summer you can swim in them.\n\nIn the middle there's a building that imitates the Royal Walls and the San Felipe moat, with a casino, a restaurant and a nightclub. It opened in 1995, almost three years after César Manrique died, and there's an exhibition about him inside.",
    },
    "playa-la-ribera": {
      summary: "A city beach a short walk from the walls.",
      howTo: "3 minutes' walk from Plaza de África, down towards the south bay.",
      photoAlt: "La Ribera beach with the walls and the cathedral behind",
      more: "Fine sand, very urban and usually busy. It's on the south bay, the Mediterranean one, where the water tends to be calmer and warmer than on the north bay.\n\nIn 2017 it renewed its Blue Flag for the eleventh year in a row. That's the award for water quality, services and safety on a beach.",
    },
    "playa-el-chorrillo": {
      summary: "The big beach on the south side, with a promenade.",
      howTo: "11 minutes' walk from Plaza de África, following the south bay west.",
      photoAlt: "El Chorrillo beach at sunset with the hill behind",
      more: "It's about 1,300 metres long. It's on the south bay, with calm, warm water.\n\nLike La Ribera, in 2017 it renewed its Blue Flag for the eleventh year in a row. That's the award for water quality, services and safety on a beach.",
    },
    "mezquita-muley-el-mehdi": {
      summary: "The oldest mosque in the city (1940), on Avenida de África.",
      description: "It was renovated a few years ago and its courtyard can be seen from the street.",
      tip: "It's a place of prayer: look at it from outside, respectfully, especially at prayer time.",
      howTo: "Avenida de África, next to El Chorrillo beach. 13 minutes' walk from Plaza de África.",
      photoAlt: "White and green minaret of the mosque",
      more: "Almost half of Ceuta's people are Muslim. According to Guía Repsol, the city has 42 mosques.\n\nWhen Ramadan ends comes Eid al-Fitr, with a big family breakfast and visits to the neighbours. About 70 days later comes Eid al-Adha, the feast of the lamb, which is a public holiday in Ceuta.",
    },
    "murallas-merinies": {
      summary: "About 500 metres of medieval wall and the Fez Gate between two towers.",
      description:
        "The Marinids built them in the Middle Ages. Of the original 1,500 metres, only the west side is left. Listed as a heritage site since 1985.",
      howTo: "23 minutes' walk west of Plaza de África. From the ferry terminal, about 18.",
      photoAlt: "Rammed-earth wall with square towers",
      more: "They are credited to the Marinid sultan Abu Said Uthman II. They worked as a citadel and as shelter for troops who had to spend the night outside the medieval city.\n\nThe Fez Gate sits between two twin towers, and there are several bastions along the wall.",
    },
    "mirador-de-isabel-ii": {
      summary: "The best photo of all of Ceuta, with Monte Hacho behind.",
      howTo: "About 4 km from the centre, up in the hills. Best by car or taxi.",
      photoAlt: "Panorama of Ceuta between two bays with Monte Hacho in the background",
      more: "From here you see the whole city and the Strait, where the Atlantic meets the Mediterranean. You drive up the García Aldave road, the N-354.\n\nAt weekends lots of Ceuta people come up for a picnic. And 1 November is the Día de la Mochila, «backpack day»: the day to head into the hills with lunch on your back.",
    },
    "playa-de-benitez": {
      summary: "A quiet beach on the north bay.",
      howTo: "25 minutes' walk from the ferry terminal, following the coast west.",
      photoAlt: "Benítez beach with ships in the Strait",
      more: "Sand mixed with gravel and pebbles. It's a neighbourhood beach, much loved by Ceuta locals.\n\nOn the north bay the water tends to be colder and choppier than on the south bay.",
    },
    calamocarro: {
      summary: "Pine woods and a cove to get away from the centre.",
      howTo: "About 4 km from the centre along the north coast road. Best by car or taxi.",
      photoAlt: "Calamocarro cove with turquoise water and the hill behind",
      more: "The beach is about 650 metres long and 15 wide. The area is protected as a special protection area for birds (ZEPA).\n\nThis coast is good for sunsets. A bit further on, in Benzú, there are small cafés for a Moroccan mint tea by the sea.",
    },
    "benzu-mujer-muerta": {
      summary: "From here, Mount Musa draws the profile of a woman lying down: the Dead Woman.",
      description: "Benzú is the westernmost neighbourhood of Ceuta, with views of the Strait and cafés serving mint tea.",
      tip: "Come at sunset: the Dead Woman's silhouette stands out against the light.",
      howTo: "About 6 km from the centre along the north coast road. Best by car or taxi.",
      photoAlt: "Mountains forming the silhouette of the Dead Woman above the sea",
      more: "The mountain that draws the silhouette is Jebel Musa, in Morocco. It's 842 metres high and about 22 km from Ceuta. Seen from Benzú it looks like a woman lying on her back: hence the name.\n\nLegend says Hercules split a mountain in two: one half is the Rock of Gibraltar, the other is Jebel Musa. In spring and autumn lots of birds cross the Strait here, like raptors, cranes and storks.",
    },
    "te-moruno": {
      summary: "With fresh mint and nice and sweet. Any place that serves it counts.",
      description: "In the cafés of Hadú and Benzú it's the norm. Sometimes it comes with Arabic pastries.",
      photoAlt: "Glass of mint tea on a café terrace by the port",
      more: "Green tea with fresh mint and sugar, and around here it's drunk quite sweet. Some places brew it over charcoal in a copper teapot.\n\nSometimes it's poured several times from the same pot: the first glass is more bitter and the next ones sweeter. It goes well with pastries like gazelle horns, made of almond with orange-blossom water and cinnamon, or chebakia, a honeyed fritter.",
    },
    campero: {
      summary: "Ceuta's sandwich. The classic is chicken hearts with Moorish marinade and aioli.",
      description: "An icon of Ceuta's street food. Every neighbourhood has its favourite.",
      photoAlt: "Chicken heart sandwich with sauce",
      more: "The star is chicken hearts: small, meaty and full of flavour. They're marinated with garlic, parsley or spices, griddled and put in the bread with melted cheese or egg.\n\nMálaga has a campero too, but there it usually has breaded chicken, ham or egg. The one with hearts is Ceuta's.",
    },
    pinchitos: {
      summary: "One of Ceuta's prides. Almost every bar serves them.",
      description: "Spiced marinated meat, beef, chicken or lamb, on a skewer, on a stick or loose.",
      photoAlt: "Plate of freshly made Moorish skewers",
      more: "The marinade has onion, lemon and spices like turmeric. To soak up the flavour, the meat is cut into cubes and left to rest in it.\n\nThere are chicken-heart ones too. Every place keeps its own spice mix, but it usually has ginger, ras el hanout, oregano, thyme and bay leaf, among others.",
    },
    "batido-de-aguacate": {
      summary: "Avocado and banana, nice and thick. The perfect end to any day in Ceuta.",
      description: "Some versions add nuts and amlou, an almond spread. Some people call it zah zah.",
      photoAlt: "Glass of green avocado shake topped with nuts",
      more: "The big version, the zah zah, has avocado, banana, pear, kiwi or other fruit, ground almonds and peanuts. There's an egg flan at the bottom and amlou on top: chopped almonds with argan oil and honey.\n\nSome people add strawberry or caramel syrup.",
    },
    salazones: {
      summary: "Roe, bonito loins and flying fish dried in the open air, the way it's done on this side of the Strait.",
      photoAlt: "Split fish hanging in the sun on a drying rack",
      more: "They're dried in the open air, hung on the «volaeras» of the Almadraba, a way of doing it typical of this side of the Strait. Each piece of bonito is protected with a net.\n\nIt's a tradition thousands of years old: there are traces of Phoenician and Roman salting, and at the Late Roman Basilica museum you can see where it was done. In the early 20th century it employed up to 2,000 people in Ceuta. Some call it «the ham of the sea».",
    },
    "trenzas-de-agustina": {
      summary: "Fried dough braids soaked in honey and topped with nuts. Ceuta's sweet.",
      description: "Made with flour, egg, oil, citrus peel and anise, sometimes with custard.",
    },
    "romeria-san-antonio": {
      summary: "A day out on Monte Hacho: mass, a procession through the pine woods and blessed bread rolls.",
      description: "Every 13 June, a local holiday. Everything is free. Bring water, sun cream and comfy shoes.",
      howTo: "Pilgrims meet at the entrance of San Amaro park and walk up to the hermitage.",
    },
    "fiestas-patrona": {
      summary: "The patron saint goes out into the streets: flower offering on 4 August and procession on the 5th.",
      howTo: "It all happens around the sanctuary, on Plaza de África.",
    },
    ...eventosCeutaEn,
  },
  neighborhoods: { centro: "Centre", "puerto": "Port and La Ribera", "campo-exterior": "Outer area" },
  categories: {
    monumento: "Monument",
    vistas: "Views",
    plaza: "Square",
    museo: "Museum",
    playa: "Beach",
    naturaleza: "Nature",
    ocio: "Leisure",
    llegada: "Arrival",
    sabores: "Flavours",
    evento: "Event",
    comercio: "Local shop",
    "cafe-te": "Coffee and tea",
    alimentacion: "Food",
    "bebe-infancia": "Baby and kids",
    moda: "Fashion",
    hogar: "Home",
    "salud-belleza": "Health and beauty",
    "libros-ocio": "Books and leisure",
    restauracion: "Bars and restaurants",
  },
  collections: {
    "barrio-centro": "Centre",
    "barrio-puerto": "Port and La Ribera",
    "barrio-campo-exterior": "Outer area",
    "sabores-de-ceuta": "Flavours of Ceuta",
    "ruta-expres-48h": "48-hour express route",
    "ruta-paseo-centro": "A stroll through the centre",
    "cuatro-culturas": "The four cultures",
    "ruta-museos": "Museum route",
    "ruta-playas": "Beach route",
    "navidad-2026": "Christmas in Ceuta 2026",
  },
  levels: {
    1: { name: "Tourist", rule: "Your first stamp", unlocks: "See the map, check in and save places to visit" },
    2: { name: "Explorer", rule: "1 complete neighbourhood", unlocks: "“Do it like a local” challenges and partner rewards" },
    3: { name: "Local", rule: "3 complete neighbourhoods and 1 challenge", unlocks: "Suggest places and have your recommendation count" },
    4: { name: "Honorary Caballa", rule: "Almost all of Ceuta", unlocks: "Create collections and appear in “Locals”" },
  },
};
