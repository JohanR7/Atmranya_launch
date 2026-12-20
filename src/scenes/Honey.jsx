import Story from '../components/Story/Story'
import { honeyArt } from './art/honeyArt'

export default function Honey() {
  return (
    <Story
      id="honey"
      eyebrow="Wild honey"
      title="Gathered from the forest, the way it always has been"
      art={honeyArt}
      artLabel="Silhouette drawing: under a spiral sun, a honey gatherer climbs a tall tree on wooden pegs, holding smoke up to a wild hive, while a basket of comb is lowered on a rope to a helper and a woman carries a pot of honey home on her head."
      products={['Natural honey', 'Tulsi honey', 'Ginger honey']}
    >
      <p>
        Our honey comes from wild hives in the forests of Wayanad and Malappuram, collected by the Kattunaikar and
        Kadar communities, whose knowledge of these forests has been handed down for generations.
      </p>
      <p>
        We work with them under the guidance of KIRTADS, the Government of Kerala’s institute for tribal research
        and development, so that the partnership is fair, respectful and built to last.
      </p>
    </Story>
  )
}
