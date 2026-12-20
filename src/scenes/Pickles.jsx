import Story from '../components/Story/Story'
import { pickleArt } from './art/pickleArt'

export default function Pickles() {
  return (
    <Story
      id="pickles"
      eyebrow="Forest pickles"
      title="Made by hand, in the villages where the recipes began"
      art={pickleArt}
      artLabel="Silhouette drawing: under a spiral sun, one woman cuts wild mangoes beside a full basket while another stirs a small pot over a fire, with pots of finished pickle on a table next to her, between a mango tree and tall bamboo."
      products={['Wild mango', 'Wild ginger', 'Wild bamboo']}
      flip
    >
      <p>
        Wild mangoes, wild ginger and bamboo are gathered from the same forests, then made into pickles by tribal
        women in their own villages, with recipes and methods kept alive through generations.
      </p>
      <p>
        Each batch then comes to our facility nearby, where it is checked and packed, so every jar tastes of the
        village it came from.
      </p>
    </Story>
  )
}
