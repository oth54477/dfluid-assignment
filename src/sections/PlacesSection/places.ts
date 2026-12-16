import type { Continent } from '../../lib/placeFilters'
import angkor800 from '../../assets/images/card-angkor-wat-800.webp'
import angkorFull from '../../assets/images/card-angkor-wat-full.webp'
import empire800 from '../../assets/images/card-empire-state-800.webp'
import empireFull from '../../assets/images/card-empire-state-full.webp'
import fallingwater800 from '../../assets/images/card-fallingwater-800.webp'
import fallingwaterFull from '../../assets/images/card-fallingwater-full.webp'
import forbidden800 from '../../assets/images/card-forbidden-city-800.webp'
import forbiddenFull from '../../assets/images/card-forbidden-city-full.webp'
import himeji800 from '../../assets/images/card-himeji-castle-800.webp'
import himejiFull from '../../assets/images/card-himeji-castle-full.webp'
import machu800 from '../../assets/images/card-machu-picchu-800.webp'
import machuFull from '../../assets/images/card-machu-picchu-full.webp'
import pisa800 from '../../assets/images/card-pisa-800.webp'
import pisaFull from '../../assets/images/card-pisa-full.webp'
import royal800 from '../../assets/images/card-royal-exhibition-800.webp'
import royalFull from '../../assets/images/card-royal-exhibition-full.webp'
import sagrada800 from '../../assets/images/card-sagrada-familia-800.webp'
import sagradaFull from '../../assets/images/card-sagrada-familia-full.webp'
import basil800 from '../../assets/images/card-saint-basils-800.webp'
import basilFull from '../../assets/images/card-saint-basils-full.webp'
import sydney800 from '../../assets/images/card-sydney-opera-house-800.webp'
import sydneyFull from '../../assets/images/card-sydney-opera-house-full.webp'
import taj800 from '../../assets/images/card-taj-mahal-800.webp'
import tajFull from '../../assets/images/card-taj-mahal-full.webp'

export interface Place {
  id: string
  /** 카드 제목행 왼쪽 — "나라, 장소" (시안 형식) */
  title: string
  /** 공사를 시작한 해 (제공 카드 Pisa 1173·Sagrada Família 1882 와 같은 기준) */
  year: number
  continent: Continent
  body: string
  image: { small: string; full: string; alt: string }
  /** 과제 제공 이미지는 null. Wikimedia Commons 이미지는 라이선스 표기 */
  credit: { author: string; license: string; licenseUrl: string | null; source: string } | null
}

const COMMONS = 'https://commons.wikimedia.org/wiki/File:'

/** 제공 카드 4장(시안 문구, 오타 Pica→Pisa 수정) + Wikimedia Commons 8장 — Asia·Oceania 가 비지 않게 */
export const PLACES: readonly Place[] = [
  {
    id: 'pisa',
    title: 'Italy, Pisa',
    year: 1173,
    continent: 'europe',
    body: "The Leaning Tower of Pisa, or simply the Tower of Pisa (torre di Pisa), is the campanile, or freestanding bell tower, of Pisa Cathedral. It is known for its nearly four-degree lean, the result of an unstable foundation. The tower is one of three structures in the Pisa's Cathedral Square (Piazza del Duomo), which includes the cathedral and Pisa Baptistry.",
    image: {
      small: pisa800,
      full: pisaFull,
      alt: 'The white marble Leaning Tower of Pisa beside the cathedral',
    },
    credit: null,
  },
  {
    id: 'sagrada-familia',
    title: 'Spain, Sagrada Família',
    year: 1882,
    continent: 'europe',
    body: 'The Basílica i Temple Expiatori de la Sagrada Família, otherwise known as Sagrada Família, is a church under construction in the Eixample district of Barcelona, Catalonia, Spain. It is the largest unfinished Catholic church in the world. Designed by Catalan architect Antoni Gaudí (1852–1926), in 2005 his work on Sagrada Família was added to an existing (1984) UNESCO World Heritage Site, "Works of Antoni Gaudí". On 7 November 2010, Pope Benedict XVI consecrated the church and proclaimed it a minor basilica.',
    image: {
      small: sagrada800,
      full: sagradaFull,
      alt: 'The spires of the Sagrada Família basilica against a blue sky',
    },
    credit: null,
  },
  {
    id: 'fallingwater',
    title: 'US, Fallingwater',
    year: 1935,
    continent: 'america',
    body: "Fallingwater is a house designed by the architect Frank Lloyd Wright in 1935. Situated in the Mill Run section of Stewart township, in the Laurel Highlands of southwest Pennsylvania, about 70 miles (110 km) southeast of Pittsburgh in the United States, it is built partly over a waterfall on the Bear Run river. The house was designed to serve as a weekend retreat for Liliane and Edgar J. Kaufmann, the owner of Pittsburgh's Kaufmann's Department Store.",
    image: {
      small: fallingwater800,
      full: fallingwaterFull,
      alt: 'Fallingwater house cantilevered over a waterfall in the woods',
    },
    credit: null,
  },
  {
    id: 'saint-basils',
    title: "Russia, Saint Basil's Cathedral",
    year: 1555,
    continent: 'europe',
    body: "The Cathedral of Vasily the Blessed (Russian: Собор Василия Блаженного, romanized: Sobor Vasiliya Blazhennogo), known in English as Saint Basil's Cathedral, is an Orthodox church in Red Square of Moscow, and is one of the most popular cultural symbols of Russia.",
    image: {
      small: basil800,
      full: basilFull,
      alt: "The colourful onion domes of Saint Basil's Cathedral in Moscow",
    },
    credit: null,
  },
  {
    id: 'angkor-wat',
    title: 'Cambodia, Angkor Wat',
    year: 1113,
    continent: 'asia',
    body: 'Angkor Wat was begun early in the 12th century under the Khmer king Suryavarman II as a temple dedicated to Vishnu, and later became a Buddhist site. Its five sandstone towers rise above a vast moat and galleries carved with long narrative reliefs. It is one of the largest religious monuments in the world and appears on the national flag of Cambodia.',
    image: {
      small: angkor800,
      full: angkorFull,
      alt: 'The towers of Angkor Wat reflected in a lotus pond',
    },
    credit: {
      author: 'Bjørn Christian Tørrissen',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      source: `${COMMONS}Angkor_Wat.jpg`,
    },
  },
  {
    id: 'forbidden-city',
    title: 'China, Forbidden City',
    year: 1406,
    continent: 'asia',
    body: 'The Forbidden City in Beijing was the imperial palace of the Ming and Qing dynasties for almost five hundred years. Construction started in 1406 and the complex of courtyards, halls and yellow-tiled roofs was finished by 1420. Today it houses the Palace Museum, one of the most visited museums in the world.',
    image: {
      small: forbidden800,
      full: forbiddenFull,
      alt: 'Yellow-tiled roofs of the Forbidden City seen from Jingshan hill',
    },
    credit: {
      author: 'Pixelflake',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
      source: `${COMMONS}The_Forbidden_City_-_View_from_Coal_Hill.jpg`,
    },
  },
  {
    id: 'himeji-castle',
    title: 'Japan, Himeji Castle',
    year: 1601,
    continent: 'asia',
    body: 'Himeji Castle stands on a hill above the city of Himeji. The present castle was rebuilt from 1601 by Ikeda Terumasa, and its white plastered walls earned it the nickname "White Heron Castle". It survived war, earthquakes and fire largely intact and is regarded as the finest surviving example of Japanese castle architecture.',
    image: {
      small: himeji800,
      full: himejiFull,
      alt: 'The white keep of Himeji Castle under a clear sky',
    },
    credit: {
      author: 'Nikos Kitsakis',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      source: `${COMMONS}Himeji_castle_in_may_2015.jpg`,
    },
  },
  {
    id: 'taj-mahal',
    title: 'India, Taj Mahal',
    year: 1632,
    continent: 'asia',
    body: 'The Taj Mahal is a white marble mausoleum on the bank of the Yamuna river in Agra. The Mughal emperor Shah Jahan commissioned it for his wife Mumtaz Mahal, and work began in 1632. Its domed tomb, four minarets and formal gardens make it one of the best-known buildings in the world.',
    image: {
      small: taj800,
      full: tajFull,
      alt: 'The white marble domes and minarets of the Taj Mahal',
    },
    credit: {
      author: 'Yann; edited by Jim Carter',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      source: `${COMMONS}Taj_Mahal_(Edited).jpeg`,
    },
  },
  {
    id: 'machu-picchu',
    title: 'Peru, Machu Picchu',
    year: 1450,
    continent: 'america',
    body: 'Machu Picchu is an Inca citadel built around 1450 on a mountain ridge high above the Urubamba valley. Its dry-stone walls, terraces and temples were abandoned about a century later and stayed largely unknown to the outside world until the early 20th century.',
    image: {
      small: machu800,
      full: machuFull,
      alt: 'Stone ruins and terraces of Machu Picchu with Huayna Picchu behind',
    },
    credit: {
      author: 'Draceane',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      source: `${COMMONS}Machu_Picchu,_2023_(012).jpg`,
    },
  },
  {
    id: 'empire-state',
    title: 'US, Empire State Building',
    year: 1930,
    continent: 'america',
    body: 'The Empire State Building is an Art Deco skyscraper in Midtown Manhattan, New York City. Construction began in March 1930 and the building opened just over a year later, in May 1931. It was the tallest building in the world for nearly forty years and remains one of the symbols of the city.',
    image: {
      small: empire800,
      full: empireFull,
      alt: 'Aerial view of the Empire State Building above Manhattan',
    },
    credit: {
      author: 'Sam Valadi',
      license: 'Public domain',
      licenseUrl: null,
      source: `${COMMONS}Empire_State_Building_(aerial_view).jpg`,
    },
  },
  {
    id: 'sydney-opera-house',
    title: 'Australia, Sydney Opera House',
    year: 1959,
    continent: 'oceania',
    body: 'The Sydney Opera House sits on Bennelong Point in Sydney Harbour. Designed by Danish architect Jørn Utzon, it was begun in 1959 and opened in 1973. Its shell-like roofs made it one of the most recognisable buildings of the 20th century, and it was added to the UNESCO World Heritage List in 2007.',
    image: {
      small: sydney800,
      full: sydneyFull,
      alt: 'The white sail-shaped roofs of the Sydney Opera House by the harbour',
    },
    credit: {
      author: 'Matthew Field',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
      source: `${COMMONS}Sydney_opera_house_side_view.jpg`,
    },
  },
  {
    id: 'royal-exhibition',
    title: 'Australia, Royal Exhibition Building',
    year: 1879,
    continent: 'oceania',
    body: "The Royal Exhibition Building in Melbourne's Carlton Gardens was built in 1879–80 for the Melbourne International Exhibition. In 1901 it hosted the opening of the first Parliament of Australia. It is one of the few surviving great halls from the age of international exhibitions.",
    image: {
      small: royal800,
      full: royalFull,
      alt: 'The domed Royal Exhibition Building behind a bed of flowers and a fountain',
    },
    credit: {
      author: 'Diliff, straightened by Ian Fieggen',
      license: 'CC BY 2.5',
      licenseUrl: 'https://creativecommons.org/licenses/by/2.5',
      source: `${COMMONS}Royal_exhibition_building_tulips_straight.jpg`,
    },
  },
]
