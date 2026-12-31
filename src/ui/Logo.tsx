/** The mark: a madras-wrapped parcel going into an open box. The name beside it says what it is, so it is hidden from screen readers. */
export function Logo() {
  return (
    <svg className="logo" viewBox="5 7 54 50" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="logo-parcel"><path d="M32 9l10 4v11l-10 4-10-4V13z" /></clipPath>
      </defs>
      <path d="M12 31l20-8-4-6-20 8z" fill="#C48A4E" />
      <path d="M32 23l20 8 4-6-20-8z" fill="#D39A5C" />
      <path d="M12 31l20-8v16z" fill="#7A4C22" />
      <path d="M32 23l20 8-20 8z" fill="#8F5B2B" />
      <path d="M32 9l10 4-10 4-10-4z" fill="#FFC42E" />
      <path d="M22 13l10 4v11l-10-4z" fill="#E3A500" />
      <path d="M32 17l10-4v11l-10 4z" fill="#F4B614" />
      <g clipPath="url(#logo-parcel)" strokeWidth="2.2">
        <path d="M27 11l10 4M37 11l-10 4" stroke="#D12A59" />
        <path d="M27 14v13M21 18.1l11 4.4" stroke="#A81B45" />
        <path d="M37 14v13M32 22.5l11-4.4" stroke="#BD2150" />
      </g>
      <path d="M12 31l20 8v16l-20-8z" fill="#C48A4E" />
      <path d="M32 39l20-8v16l-20 8z" fill="#E0AB6E" />
      <path d="M12 31l20 8-5 5-20-8z" fill="#D9A265" />
      <path d="M32 39l20-8 5 5-20 8z" fill="#EDBE86" />
    </svg>
  )
}
