const icons = {
  shield: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <path fill-rule="evenodd" d="M32 3 56 12 54 34 47 48 32 60 17 48 10 34 8 12ZM32 9 14 16 16 33 22 44 32 53 42 44 48 33 50 16Z"/>
    <path d="M32 14 45 19 43 32 39 40 32 47 25 40 21 32 19 19Z" opacity=".48"/>
    <path d="M32 14V47L25 40 21 32 19 19Z"/>
    <path fill="#fff" d="M8 12 32 3 56 12 32 8ZM32 14 30 29 21 32 19 19Z" opacity=".85"/>
  </svg>`,
  jump: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <path d="M32 3 56 29 36 22 32 51 28 22 8 29Z"/>
    <path fill="#fff" d="M32 3V15L8 29ZM32 51V15L36 22Z" opacity=".88"/>
    <path d="M23 28 22 50 17 35ZM41 28 47 35 42 50ZM14 41 17 51 7 49ZM50 41 57 49 47 51Z"/>
    <path d="M5 53 32 55 59 53 49 59H15Z" opacity=".74"/>
  </svg>`,
  dash: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <path d="M16 11H30L42 31 23 53H9L28 31ZM35 11H48L61 31 42 53H29L48 31Z"/>
    <path fill="#fff" d="M16 11H30L42 31H37ZM35 11H48L61 31H56Z" opacity=".84"/>
    <path d="M6 20H17L20 25ZM2 30H23L18 36ZM4 41H14L10 46Z" opacity=".8"/>
  </svg>`,
  shoot: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <path d="M5 34 34 12Q52 3 58 19T46 43L10 57 24 41 4 46 29 26Z"/>
    <path fill="#fff" d="M33 23C43 11 57 17 53 29Q51 36 40 39L24 44 35 33 23 36Z" opacity=".94"/>
    <path d="M5 22 28 11 14 22ZM34 54 58 42 49 52Z"/>
  </svg>`,
  punch: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <g transform="rotate(37 32 32)">
      <path d="M12 16 15 12H20V31H12ZM23 10 26 7H32V31H23ZM35 8H41L44 11V31H35ZM47 14H51L55 18V31H47Z"/>
      <path fill="#fff" opacity=".85" d="M12 16 15 12H20V17L12 22ZM23 10 26 7H32V13L23 19ZM35 8H41L44 11V14L35 19ZM47 14H51L55 18 47 23Z"/>
      <path d="M13 34H36L31 41 21 43 17 50 9 40V29L13 31ZM40 34H54L49 45 42 50H22L24 46 33 44Z"/>
      <path d="M18 53H43V60H18Z"/>
      <path fill="#fff" d="M23 55H32V58H23Z"/>
    </g>
  </svg>`,
  charge: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <path d="M34 4H48L35 26H48L21 60 28 37H16Z"/>
    <path fill="#fff" d="M48 4 35 26 25 32ZM21 60 28 37 41 32Z" opacity=".85"/>
    <path d="M27 7A25 25 0 0 0 18 53L20 47A19 19 0 0 1 23 15ZM49 13A25 25 0 0 1 31 57L37 50A19 19 0 0 0 46 18Z"/>
  </svg>`,
  super: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
    <path d="M32 1 38 20 54 10 44 26 63 32 44 38 54 54 38 44 32 63 26 44 10 54 20 38 1 32 20 26 10 10 26 20Z"/>
    <path fill="#fff" d="M32 1 34 26 44 20 38 30 63 32 38 34 44 44 34 38 32 63 30 38 20 44 26 34 1 32 26 30 20 20 30 26Z"/>
    <path fill="none" stroke="currentColor" stroke-width="3" d="M6 24Q11 10 24 6M40 6Q55 11 58 24M6 40Q11 54 24 58M40 58Q55 53 58 40"/>
  </svg>`
};

// The centre mark identifies the equipped ultimate even with an empty gauge.
const finishMarks=[
  '<circle cx="32" cy="32" r="20" stroke-width="4" stroke="currentColor" fill="none"/><path d="M29 3h6v17h-6zM29 44h6v17h-6zM3 29h17v6H3zM44 29h17v6H44zM32 21l10 11-10 10-10-10z"/>',
  '<path d="M8 4l12 6 28 31 6-5 4 4-6 6 7 8-5 5-8-7-6 6-4-4 5-6L10 20z"/><path d="M56 4 44 10 35 21 43 29 54 20zM22 35l7 8-6 5 5 6-4 4-6-6-8 7-5-5 7-8-6-6 4-4 6 5z"/>',
  '<path d="M37 3 15 33h13l-7 27 27-35H33l14-22zM19 7 4 28h8zM45 55l15-21h-8z"/>',
  '<path fill-rule="evenodd" d="m32 2 25 14v28L32 60 7 44V16Zm0 7L13 20v20l19 12 19-12V20Z"/><path d="M17 35v-9l9 5 6-15 6 15 9-5v9L32 46z"/>',
  '<path d="M2 11 25 17 32 26 39 17 62 11 52 24 40 27 32 52 24 27 12 24zM8 28l13 3 5 11-13-6zM56 28l-13 3-5 11 13-6z"/>',
  '<path d="M8 32C4 7 35-2 51 14 32 6 20 17 19 31 18 39 22 46 32 48 14 51 8 42 8 32ZM56 32C60 57 29 66 13 50 32 58 44 47 45 33 46 25 42 18 32 16 50 13 56 22 56 32Z"/><circle cx="32" cy="32" r="8"/>'
].map(shape=>'<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">'+shape+'</svg>');
