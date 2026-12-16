import profile1 from '../../assets/images/profile-1.webp'
import profile2 from '../../assets/images/profile-2.webp'
import profile3 from '../../assets/images/profile-3.webp'

export interface Profile {
  id: string
  title: string
  body: string
  image: string
  imageAlt: string
}

/** 시안(Zeplin 섹션 1) 순서·문구 그대로. 화면에는 섞어서 보여 준다. */
export const PROFILES: readonly Profile[] = [
  {
    id: 'profile-1',
    title: 'Sed ut perspiciatis',
    body: 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem.',
    image: profile1,
    imageAlt: 'Smiling woman with long brown hair',
  },
  {
    id: 'profile-2',
    title: 'Lorem ipsum dolor',
    body: 'Amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis.',
    image: profile2,
    imageAlt: 'Bearded man in a black T-shirt looking to the side',
  },
  {
    id: 'profile-3',
    title: 'Nemo enim ipsam',
    body: 'Consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor.',
    image: profile3,
    imageAlt: 'Ginger kitten sleeping on its back with paws up',
  },
]
