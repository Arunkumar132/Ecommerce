import type { Product } from './api';

type Props = { product: Pick<Product, 'id' | 'name'>; className?: string };

export default function ProductArtwork({ product, className = '' }: Props) {
  const variant = Number(product.id.split('-').at(-1)) || 1;
  const palette = [
    { paper: '#f3e8dc', main: '#b96343', dark: '#773e37', light: '#e9b989' },
    { paper: '#e9eee7', main: '#527466', dark: '#294f45', light: '#b5cbb2' },
    { paper: '#eee8f2', main: '#83749c', dark: '#564969', light: '#d0bedc' },
    { paper: '#f4e9df', main: '#d18a62', dark: '#855340', light: '#ecc9a7' },
  ][(variant - 1) % 4];

  let object = <path d="M104 69h92l18 119H86L104 69Z" fill={palette.main} />;
  if (variant === 1) {
    object = <>
      <path d="M117 76c0-12 10-22 22-22h22c12 0 22 10 22 22l22 111H95l22-111Z" fill={palette.main} />
      <path d="m116 82-26 30 19 16 17-23m37-23 26 30-19 16-17-23" fill={palette.light} />
      <path d="M143 57v35m14-35v35" stroke={palette.dark} strokeWidth="4" strokeLinecap="round" />
      <path d="M133 140h28" stroke={palette.dark} strokeWidth="3" strokeLinecap="round" opacity=".55" />
    </>;
  } else if (variant === 2) {
    object = <>
      <path d="M104 96h104l13 91H91l13-91Z" fill={palette.main} />
      <path d="M126 101V79c0-18 12-31 30-31s30 13 30 31v22" fill="none" stroke={palette.dark} strokeWidth="9" strokeLinecap="round" />
      <path d="M108 119h96" stroke={palette.light} strokeWidth="4" opacity=".9" />
      <path d="M143 141h28" stroke={palette.dark} strokeWidth="4" strokeLinecap="round" opacity=".55" />
    </>;
  } else if (variant === 3) {
    object = <>
      <ellipse cx="152" cy="164" rx="72" ry="19" fill={palette.light} />
      <ellipse cx="152" cy="153" rx="62" ry="16" fill="#fffaf3" />
      <path d="M115 83h53v48c0 20-12 33-27 33s-26-13-26-33V83Z" fill={palette.main} />
      <path d="M168 94h17c18 0 18 29 0 29h-17" fill="none" stroke={palette.dark} strokeWidth="7" />
      <path d="M120 93h43" stroke={palette.light} strokeWidth="5" strokeLinecap="round" />
    </>;
  } else if (variant === 4) {
    object = <>
      <rect x="91" y="68" width="122" height="111" rx="18" fill={palette.main} />
      <path d="M106 83h92v81h-92z" fill={palette.light} />
      <path d="m106 124 46-41 46 41-46 40-46-40Z" fill={palette.main} opacity=".82" />
      <path d="M152 84v79M108 124h88" stroke="#fffaf3" strokeWidth="3" opacity=".8" />
    </>;
  } else if (variant === 5) {
    object = <>
      <path d="M138 56h28l-5 37h-18l-5-37Zm0 98h28l5 43h-38l5-43Z" fill={palette.main} />
      <circle cx="152" cy="126" r="48" fill={palette.dark} />
      <circle cx="152" cy="126" r="39" fill="#fffaf3" />
      <circle cx="152" cy="126" r="3.5" fill={palette.dark} />
      <path d="m152 126 17-17m-17 17v-24" stroke={palette.dark} strokeWidth="4" strokeLinecap="round" />
      <path d="M152 91v5m0 60v5m-35-35h5m60 0h5" stroke={palette.main} strokeWidth="3" strokeLinecap="round" />
    </>;
  } else if (variant === 6) {
    object = <>
      <path d="M94 104c0-12 10-22 22-22h70c12 0 22 10 22 22v58c0 12-10 22-22 22h-70c-12 0-22-10-22-22v-58Z" fill={palette.main} />
      <path d="M110 108h82v49h-82z" fill={palette.light} />
      <path d="M109 105c0-15 13-26 29-26h26c16 0 29 11 29 26" fill="none" stroke={palette.dark} strokeWidth="5" />
      <path d="M132 132h40" stroke={palette.dark} strokeWidth="4" strokeLinecap="round" opacity=".55" />
    </>;
  } else if (variant === 7) {
    object = <>
      <path d="M88 76h128v103H88z" fill={palette.main} />
      <path d="M101 76v103m27-103v103m27-103v103m27-103v103" stroke={palette.light} strokeWidth="8" opacity=".9" />
      <path d="M88 103h128m-128 51h128" stroke={palette.dark} strokeWidth="4" opacity=".55" />
      <path d="M216 77c-2 18-11 30-25 38" stroke="#fffaf3" strokeWidth="4" opacity=".8" />
    </>;
  } else if (variant === 8) {
    object = <>
      <path d="M112 90c0-23 17-39 40-39s40 16 40 39l20 84c2 9-5 16-14 16H106c-9 0-16-7-14-16l20-84Z" fill={palette.main} />
      <path d="M132 89c0-13 8-22 20-22s20 9 20 22" fill="none" stroke={palette.dark} strokeWidth="7" strokeLinecap="round" />
      <path d="M123 122h58v31h-58z" fill={palette.light} />
      <path d="M145 138h14" stroke={palette.dark} strokeWidth="4" strokeLinecap="round" />
    </>;
  }

  return (
    <svg className={`product-artwork ${className}`} viewBox="0 0 304 240" role="img" aria-label={`${product.name}, original illustrated product artwork`}>
      <rect width="304" height="240" rx="18" fill={palette.paper} />
      <circle cx="238" cy="55" r="31" fill={palette.light} opacity=".45" />
      <circle cx="59" cy="188" r="22" fill={palette.light} opacity=".42" />
      <ellipse cx="152" cy="195" rx="93" ry="13" fill={palette.dark} opacity=".1" />
      {object}
      <path d="M45 55c6-9 12-9 18 0m-9-9v18" fill="none" stroke={palette.dark} strokeWidth="2.5" strokeLinecap="round" opacity=".5" />
    </svg>
  );
}
