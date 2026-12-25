// Inline symbols inherit each card’s type colors on both the market and roster.
export function mountTicketArt() {
  document.querySelector(".symbols defs").insertAdjacentHTML("afterbegin", `
   <!-- The two sides of the ticket meet along a half-turn symmetric curve.
        A single ink on both sides produces the mono-type edition. -->
   <radialGradient id="center-light" cx=".5" cy=".57" r=".6">
    <stop stop-color="#fff" stop-opacity=".76"/>
    <stop offset=".68" stop-color="#f0faff" stop-opacity=".26"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
   </radialGradient>
   <symbol id="ticket-print" viewBox="0 0 100 74">
    <path fill="var(--first)" d="M0 0H100V70H0Z"/>
    <path fill="var(--second)" d="M0 72C34 20 66 52 100 0V72Z"/>
    <path fill="var(--first-edge)" d="M0 0H81C47 27 23 17 0 48Z"/>
    <path fill="var(--second-edge)" d="M100 72H19C53 45 77 55 100 24Z"/>
    <path fill="#fff" opacity=".32" d="M0 72C32 13 68 59 100 0C76 64 24 8 0 72Z"/>
    <path fill="url(#center-light)" d="M0 0H100V71H0Z"/>
    <path d="M0 54C28 15 53 31 88 0M12 72C47 41 72 57 100 18"
          fill="none" stroke="white" stroke-width=".55" opacity=".65"/>
    <path d="M0 64Q50 49 100 64V71H0Z" fill="white" opacity=".32"/>
    <path d="M0 69Q50 55 100 69V74H0Z" fill="var(--paper)"/>
   </symbol>
   <symbol id="rank-Diamond" viewBox="0 0 24 24">
    <path d="M1 9 6 3H18L23 9 12 22Z" fill="#0875a8"/>
    <path d="M2.7 9 6.6 4.6H17.4L21.3 9Z" fill="#89f5ff"/>
    <path d="M2.7 9H21.3L12 19.8Z" fill="#299fe8"/>
    <path d="M8.2 9 12 4.4 15.8 9 12 19.8Z" fill="#85e6ff"/>
    <path d="M6.6 4.6H12L8.2 9H2.7ZM8.2 9H15.8L12 13Z" fill="#faffff"/>
    <path d="M15.8 9H21.3L12 19.8Z" fill="#1c6abb"/>
   </symbol>
   <symbol id="rank-Gold" viewBox="0 0 24 24">
    <path d="M1 6 7 10 12 3 17 10 23 6 20 20H4Z" fill="#a35404" stroke="#a35404" stroke-linejoin="round"/>
    <path d="M3 9 8 12 12 5 17 12 21 9 19.3 16H4.7Z" fill="#ffcd34"/>
    <path d="M3 9 8 12 12 5 11 14 4 14" fill="#ffed94"/>
    <path d="M12 10 14 13 12 16 10 13Z" fill="#ef7900"/>
    <path d="M5 18H19" stroke="#ffe27b" stroke-width="2"/>
   </symbol>
   <symbol id="rank-Silver" viewBox="0 0 24 24">
    <path d="M12 1 22 6V15L12 23 2 15V6Z" fill="#505d7d"/>
    <path d="M12 3 20 7V14L12 20 4 14V7Z" fill="#b8cae3"/>
    <path d="M12 3V20L4 14V7Z" fill="#fff"/>
    <path d="M6 9 12 6 18 9V12L12 9 6 12Z" fill="#94a6bd"/>
    <path d="M6 13 12 10 18 13 12 17Z" fill="#8494ab"/>
   </symbol>
   <symbol id="rank-Bronze" viewBox="0 0 24 24">
    <path d="M8 2H16L22 8V16L16 22H8L2 16V8Z" fill="#9c431e"/>
    <path d="M8.7 4H15L20 9V15L15 20H9L4 15V9Z" fill="#e78550"/>
    <path d="M9 4H15L18 7 7 18 4 15V9Z" fill="#ffc590"/>
    <circle cx="12" cy="12" r="5.6" fill="#b65626"/>
    <circle cx="12" cy="12" r="4.3" fill="#f89957"/>
   </symbol>
  `);
}
