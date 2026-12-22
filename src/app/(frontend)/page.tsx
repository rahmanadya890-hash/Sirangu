
import App from '@/pelanggan/App'
import type { MenuCard } from '@/lib/sirangu-client'

const products: MenuCard[] = [
  {
    id: 'mix-chili-oil',
    name: 'Mix Chili Oil',
    price: 15000,
    description: 'Campuran tulang rangu ayam dan ceker tanpa tulang dengan bumbu chili oil.',
    image: '/images/mix chili oil.jpeg',
    drink: false,
    available: true,
    height: 639,
  },
  {
    id: 'mix-cabe-ijo',
    name: 'Mix Cabe Ijo',
    price: 15000,
    description: 'Campuran tulang rangu ayam dan ceker tanpa tulang dengan bumbu cabe ijo.',
    image: '/images/mix cabe ijo.jpeg',
    drink: false,
    available: true,
    height: 642,
  },
  {
    id: 'tulang-chili-oil',
    name: 'Tulang Chili Oil',
    price: 10000,
    description: 'Tulang rangu ayam dengan bumbu chili oil.',
    image: '/images/tulang rangu chili oil.jpeg',
    drink: false,
    available: true,
    height: 664,
  },
  {
    id: 'tulang-cabe-ijo',
    name: 'Tulang Cabe Ijo',
    price: 10000,
    description: 'Tulang rangu ayam dengan bumbu cabe ijo.',
    image: '/images/tulang rangu cabe ijo.jpeg',
    drink: false,
    available: true,
    height: 677,
    offset: true,
  },
  {
    id: 'ceker-chili-oil',
    name: 'Ceker Chili Oil',
    price: 10000,
    description: 'Ceker ayam tanpa tulang dengan bumbu chili oil.',
    image: '/images/ceker chili oil.jpeg',
    drink: false,
    available: true,
    height: 658,
  },
  {
    id: 'es-teh-sirangu',
    name: 'Es Teh Sirangu',
    price: 5000,
    description: 'Es teh Sirangu.',
    image: '/images/es teh sirangu.jpeg',
    drink: true,
    available: true,
    height: 683,
  },
]

export default function HomePage() {
  return <App products={products} />
}