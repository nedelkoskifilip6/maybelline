export type Category = 'face' | 'lips' | 'eyes' | 'blush' | 'complexion';
export type Product = {
  id: string; name: string; category: 'face' | 'lips' | 'eyes';
  type: string; description: string; detail: string; href: string; sourceLabel: string;
  image?: string; imageAlt?: string; credit?: string; study?: boolean; background: string; pigment: string;
};

export const shades = [
  {name: 'Nude Burn', color: '#b9756d', background: '#e9c4bd'},
  {name: 'Rose Flush', color: '#c0607c', background: '#efd0d9'},
  {name: 'Fuchsia Spark', color: '#b73572', background: '#e7b3ce'},
  {name: 'Berry Flame', color: '#8f304f', background: '#d6a4ba'},
];

export const constellations: Record<Category, {text: string; label: string; anchor: string}> = {
  face: {text: 'Your expression. From the very first layer.', label: 'Explore face', anchor: '#collections'},
  lips: {text: 'A little gloss. A lot to say.', label: 'Explore lips', anchor: '#collections'},
  eyes: {text: 'Every glance tells a different story.', label: 'Explore eyes', anchor: '#collections'},
  blush: {text: 'A little pigment. A whole new perspective.', label: 'Meet your color', anchor: '#makeup'},
  complexion: {text: 'The beginning of every possibility.', label: 'Explore complexion', anchor: '#collections'},
};

export const products: Product[] = [
  {id:'lifter-plump', name:'Lifter Plump', category:'lips', type:'The gloss archive',
    description:'Lip-plumping gloss · Editorial archive',
    detail:'A real Lifter Plump photograph from the editorial archive. The photographed shade is not identified. This concept does not claim current availability. Explore the official brand page for product information.',
    href:'https://www.maybelline.com/lip-makeup/lip-gloss/lifter-plump-lip-plumping-gloss-makeup',sourceLabel:'View on Maybelline',
    image:'./media/lifter-plump-editorial.jpg',imageAlt:'A real Maybelline Lifter Plump bottle photographed on pink with pepper flakes.',
    credit:'Photography: Madalina Enache / Pexels. Used under the Pexels License; resized and cropped in the layout.',background:'#efb5ce',pigment:'#bf4b70'},
  {id:'affinitone',name:'Affinitone',category:'face',type:'The complexion archive',
    description:'Foundation · Editorial archive',
    detail:'A real Maybelline Affinitone foundation tube, photographed by Andrey Ilkevich. This is an archival product photograph. No shade name, performance claim, regional availability or price is inferred from the image.',
    href:'https://unsplash.com/photos/maybelline-affinitone-foundation-tube-on-white-background-UCVtMBXGvq8',sourceLabel:'View photo source',
    image:'./media/affinitone-editorial.jpg',imageAlt:'A real Maybelline Affinitone foundation tube in a bright white studio photograph.',
    credit:'Photography: Andrey Ilkevich / Unsplash. Used under the Unsplash License; resized and cropped in the layout.',background:'#eae6e2',pigment:'#c79d85'},
  {id:'cheek-heat',name:'Cheek Heat',category:'face',type:'The art of blush',description:'Gel-cream blush · A soft, dewy finish',
    detail:'Cheek Heat is a water-based gel-cream blush with buildable color and a soft, dewy finish. Explore verified shade names in the color explorer. The pigment composition shown here is original illustrative art, not a product packshot or measured shade sample.',
    href:'https://www.maybelline.com/face-makeup/blush-and-bronzer/cheek-heat-gel-cream-blush-face-makeup?variant=Rose+Flush',sourceLabel:'View on Maybelline',background:'#edced5',pigment:'#c0607c',image:'./media/blush-pigment.jpg',imageAlt:'An original AI-generated photographic study of rose powder swept across a pale blush background. Not a product photograph.',study:true},
  {id:'sky-high',name:'Lash Sensational Sky High',category:'eyes',type:'All eyes on you',description:'Washable mascara · Length & volume',
    detail:'Lash Sensational Sky High Washable Mascara is a lengthening and volumizing mascara with a flexible brush. The black pigment composition is an original visual study, not a product packshot. See the official page for shades and full information.',
    href:'https://www.maybelline.com/eye-makeup/mascara/lash-sensational-sky-high-washable-mascara-makeup?variant=Very+Black',sourceLabel:'View on Maybelline',background:'#d9c6dc',pigment:'#111014',image:'./media/mascara-pigment.jpg',imageAlt:'An original AI-generated photographic study of a black cosmetic stroke with bristle tracks on pale lilac. Not a product photograph.',study:true},
];
