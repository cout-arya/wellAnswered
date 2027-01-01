/*
 * The motto as drawings: a friend in a cafe and an interviewer in an office, at
 * the same table. Coral is always the friend's side and blue the interviewer's.
 */

/** The friend's chair, on the left. */
const FriendChair = () => (
  <>
    <g fill="#b83a1d">
      <rect x="72" y="150" width="26" height="180" rx="12" />
      <rect x="72" y="248" width="120" height="22" rx="11" />
      <rect x="166" y="262" width="16" height="68" rx="8" />
    </g>
  </>
);

/** The learner's chair in the cafe, on the right. */
const EmptyChair = () => (
  <>
    <g fill="#b83a1d">
      <rect x="662" y="150" width="26" height="180" rx="12" />
      <rect x="568" y="248" width="120" height="22" rx="11" />
      <rect x="578" y="262" width="16" height="68" rx="8" />
    </g>
  </>
);

/** The interviewer's chair, on the right. */
const OfficeChair = () => (
  <>
    <g fill="#12307f">
      <rect x="662" y="150" width="26" height="180" rx="12" />
      <rect x="568" y="248" width="120" height="22" rx="11" />
      <rect x="578" y="262" width="16" height="68" rx="8" />
    </g>
  </>
);

/** Anu, the first speaking partner. */
const Anu = () => (
  <>
    <path fill="#2a1a22" d="M140 62c-34 8-52 48-44 108 2 16 14 24 30 22 14-30 26-62 28-96Z" />
    <path fill="#7a3f25" d="M154 124h28v30h-28z" />
    <path fill="#fff1e2" d="M104 262c-6-70 8-118 62-122 42-3 62 24 64 60l2 62Z" />
    <path fill="#f2b98e" d="M150 141c6 14 24 16 34 1l8 3c-10 22-40 22-50 0Z" />
    <path fill="#e2653f" d="M126 160c10 34 12 70 8 102h-22c-4-50 0-84 14-102Z" />
    <path fill="#f7d3b2" d="M212 190c18 22 40 30 74 28l2 22c-46 6-78-4-98-26Z" />
    <path fill="#8a4b2d" d="M282 217l24 1c8 1 8 20 0 21l-22 1Z" />
    <circle cx="170" cy="96" r="42" fill="#8a4b2d" />
    <path fill="#2a1a22" d="M126 92c-4-42 28-60 56-54 26 5 36 26 30 44-22 2-40-6-50-18-6 14-18 22-36 28Z" />
    <circle cx="148" cy="104" r="7" fill="#7a3f25" />
    <circle cx="148" cy="116" r="4" fill="#ffc36b" />
    <circle cx="192" cy="93" r="3.4" fill="#1b1f3b" />
    <path d="M184 110c6 6 14 6 20 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </>
);

/** Dev, the second speaking partner. */
const Dev = () => (
  <>
    <g transform="translate(760 0) scale(-1 1)">
          <path fill="#8f5a34" d="M578 124h28v30h-28z" />
          <path fill="#f0b93e" d="M656 262c6-70-8-118-62-122-42-3-62 24-64 60l-2 62Z" />
          <path fill="#d79a1e" d="M614 141c-6 16-32 18-42 2l-10 5c8 24 48 24 60-4Z" />
          <path fill="#f7d07a" d="M548 190c-18 22-40 30-74 28l-2 22c46 6 78-4 98-26Z" />
          <path fill="#a9683e" d="M478 217l-24 1c-8 1-8 20 0 21l22 1Z" />
          <circle cx="590" cy="96" r="42" fill="#a9683e" />
          <path fill="#2a1a22" d="M632 112c16-50-8-80-46-77-30 2-44 20-40 42 20 6 44 2 58-10 2 16 8 32 18 46Z" />
          <path fill="#2a1a22" d="M622 112c-2 22-20 30-42 27-10-2-16-6-20-12 20 2 40-2 50-16Z" />
          <circle cx="614" cy="102" r="7" fill="#8f5a34" />
          <circle cx="568" cy="91" r="3.4" fill="#1b1f3b" />
          <path d="M557 110c6 6 15 6 21 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
  </>
);

/** An interviewer with glasses. */
const Interviewer = () => (
  <>
    <path fill="#b57650" d="M578 124h28v30h-28z" />
    <path fill="#274bae" d="M656 262c6-70-8-118-62-122-42-3-62 24-64 60l-2 62Z" />
    <path fill="#fff" d="m594 142-16 34 16 40 16-40Z" />
    <path fill="#ff8a66" d="m594 158-8 14 8 34 8-34Z" />
    <path fill="#3460d2" d="M548 190c-18 22-40 30-74 28l-2 22c46 6 78-4 98-26Z" />
    <path fill="#c98a63" d="M478 217l-24 1c-8 1-8 20 0 21l22 1Z" />
    <circle cx="590" cy="96" r="42" fill="#c98a63" />
    <path fill="#1b1f3b" d="M634 100c8-46-18-68-48-64-28 3-40 22-38 40 26 4 48-2 60-16 4 18 12 30 26 40Z" />
    <circle cx="612" cy="104" r="7" fill="#b57650" />
    <circle cx="568" cy="93" r="3.4" fill="#1b1f3b" />
    <g fill="none" stroke="#1b1f3b" strokeWidth="3">
      <circle cx="567" cy="93" r="10" />
      <path d="M577 92l30 6" />
    </g>
    <path d="M556 112c6 5 14 5 20 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </>
);

/** The table between them. */
const Table = () => (
  <>
    <g fill="#1b1f3b">
      <rect x="232" y="236" width="296" height="18" rx="9" />
      <rect x="262" y="250" width="16" height="80" />
      <rect x="482" y="250" width="16" height="80" />
    </g>
  </>
);

/** A hot glass of tea. */
const Tea = () => (
  <>
    <path fill="#fff" d="M330 200h32l-5 36h-22Z" />
    <path fill="#c9702f" d="M333 212h26l-3 24h-20Z" />
    <path d="M340 190c-4-8 6-10 2-18M353 190c-4-8 6-10 2-18" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </>
);

/** A resume on the table. */
const Paper = () => (
  <>
    <path fill="#fff" d="m398 230 52-5 6 11h-60Z" />
    <path d="m408 231 32-3" stroke="#9fb4ee" strokeWidth="3" strokeLinecap="round" />
  </>
);

/** The round window of the cafe. */
const CafeWindow = () => (
  <>
    <path d="M70 470V190a120 120 0 0 1 240 0v280z" fill="#f4754f" />
    <path d="M86 400V192a104 104 0 0 1 208 0v208z" fill="#ffd9b4" />
    <circle cx="232" cy="200" r="38" fill="#ffb661" />
    <path d="M86 400v-70c50-34 92 10 128-12 30-18 56-10 80 0v82z" fill="#f4a06f" />
    <path d="M182 88h16v312h-16zM86 236h208v14H86z" fill="#f4754f" />
    <path d="M60 400h260v16H60z" fill="#b83a1d" />
  </>
);

/** Shelves with jars and books. */
const Shelf = () => (
  <>
    <path d="M346 176h98v10h-98zM346 262h98v10h-98z" fill="#d9532d" />
    <path d="M356 142h18v34h-18zM380 130h14v46h-14zM400 148h28v28h-28zM358 226h30v36h-30zM396 236h36v26h-36z" fill="#ffc9a8" />
    <path d="M362 150h6v18h-6zM364 236h18v6h-18z" fill="#d9532d" />
  </>
);

/** The office window, with the city outside. */
const OfficeWindow = () => (
  <>
    <path d="M1118 60h252v330h-252z" fill="#4c74e2" />
    <path d="M1132 74h224v302h-224z" fill="#cbd9ff" />
    <path d="M1132 220h44v156h-44zM1236 190h52v186h-52zM1322 240h34v136h-34z" fill="#8facf8" />
    <path d="M1176 150h60v226h-60zM1288 120h34v256h-34z" fill="#5e85ee" />
    <path d="M1188 168h10v12h-10zM1210 168h10v12h-10zM1188 196h10v12h-10zM1210 196h10v12h-10zM1188 224h10v12h-10zM1210 224h10v12h-10zM1298 140h12v12h-12zM1298 170h12v12h-12zM1298 200h12v12h-12zM1248 214h10v12h-10zM1266 214h10v12h-10zM1248 242h10v12h-10zM1266 242h10v12h-10z" fill="#dce6ff" />
    <path d="M1236 74h14v302h-14z" fill="#4c74e2" />
    <path d="M1104 390h280v14h-280z" fill="#12307f" />
  </>
);

/** The office clock. */
const Clock = () => (
  <>
    <circle cx="1046" cy="130" r="36" fill="#274bae" />
    <circle cx="1046" cy="130" r="28" fill="#edf2ff" />
    <path d="M1046 112v19l12 8" fill="none" stroke="#1b1f3b" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

/** A lamp that is half coral and half blue, like the room. */
const Lamp = () => (
  <>
    <path d="M690 0h60a30 14 0 0 1-60 0z" fill="#1b1f3b" />
    <path d="M717 0h6v96h-6z" fill="#1b1f3b" />
    <path d="M640 220l44-62h72l44 62z" fill="#fff3d6" opacity=".28" />
    <path d="M720 92c-44 0-70 30-74 66h74z" fill="#b83a1d" />
    <path d="M720 92c44 0 70 30 74 66h-74z" fill="#12307f" />
    <path d="M702 158h36a18 12 0 0 1-36 0z" fill="#ffe9b8" />
  </>
);

/** A plant in the cafe. */
const Plant = () => (
  <>
    <path d="M28 470l8-62h52l8 62z" fill="#8f2c14" />
    <path d="M62 410c-44-20-56-64-46-106 30 18 46 54 46 106zM62 410c-6-50 6-98 40-128 14 44 0 96-40 128zM62 410c20-36 50-52 84-50-10 32-40 50-84 50z" fill="#c2431f" />
  </>
);

/** Drawers in the office. */
const Drawers = () => (
  <>
    <path d="M1402 300h-60v170h98V300z" fill="#274bae" />
    <path d="M1352 316h78v40h-78zM1352 366h78v40h-78zM1352 416h78v40h-78z" fill="#4c74e2" />
    <path d="M1380 332h22v7h-22zM1380 382h22v7h-22zM1380 432h22v7h-22z" fill="#dce6ff" />
  </>
);

const TwoPeople = () => (
  <>
    <FriendChair />
    <Anu />
    <OfficeChair />
    <Interviewer />
    <Table />
    <Tea />
    <Paper />
  </>
);

/** The whole room, from one side of the screen to the other. */
export const Room = () => (
  <svg viewBox="0 0 1440 470" preserveAspectRatio="xMidYMax slice" aria-hidden className="block h-[clamp(15.5rem,33vw,29.375rem)] w-full">
    <CafeWindow />
    <Shelf />
    <OfficeWindow />
    <Clock />
    <Lamp />
    <Plant />
    <Drawers />
    <g transform="translate(264 74) scale(1.2)">
      <TwoPeople />
    </g>
  </svg>
);

/** Only the two people at the table. */
export const SameTable = ({ className = "" }: { className?: string }) => (
  <svg viewBox="60 20 640 310" aria-hidden className={`block w-full ${className}`}>
    <TwoPeople />
  </svg>
);

const Friend = ({ who }: { who: string }) => (who === "dev" ? <Dev /> : <Anu />);

/** A friend in the cafe, with a chair for the learner. `calm` leaves out the lamp and the shelves. */
export const Cafe = ({ who, calm = false, className = "" }: { who: string; calm?: boolean; className?: string }) => {
  return (
    <svg viewBox="0 0 960 470" preserveAspectRatio="xMidYMax slice" aria-hidden className={`block w-full ${className}`}>
      <CafeWindow />
      {!calm && (
        <>
          <Shelf />
          <g transform="translate(-142 0)">
            <path d="M690 0h60a30 14 0 0 1-60 0zM717 0h6v96h-6z" fill="#1b1f3b" />
            <path d="M640 220l44-62h72l44 62z" fill="#fff3d6" opacity=".3" />
            <path d="M720 92c-44 0-70 30-74 66h148c-4-36-30-66-74-66z" fill="#b83a1d" />
            <path d="M702 158h36a18 12 0 0 1-36 0z" fill="#ffe9b8" />
          </g>
        </>
      )}
      <Plant />
      <g transform="translate(122 74) scale(1.2)">
        <FriendChair />
        <Friend who={who} />
        <EmptyChair />
        <Table />
        {[0, 90].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <Tea />
          </g>
        ))}
      </g>
    </svg>
  );
};

/** The face of a speaking partner, for small places. */
export const Portrait = ({ who, className = "size-16 rounded-[1.25rem]" }: { who: string; className?: string }) => {
  return (
    <svg viewBox="118 40 100 100" aria-hidden className={`block shrink-0 ${who === "dev" ? "bg-sun" : "bg-friend-mid"} ${className}`}>
      <Friend who={who} />
    </svg>
  );
};

/** The room at the side of the sign-in page. */
export const Entrance = () => (
  <svg viewBox="0 0 768 470" aria-hidden className="block h-auto w-full">
    <path d="M24 372V150a74 74 0 0 1 148 0v222z" fill="#f4754f" />
    <path d="M36 330V152a62 62 0 0 1 124 0v178z" fill="#ffd9b4" />
    <circle cx="122" cy="160" r="24" fill="#ffb661" />
    <path d="M36 330v-46c40-24 80 8 124-6v52z" fill="#f4a06f" />
    <path d="M93 90h10v240H93zM36 196h124v10H36z" fill="#f4754f" />
    <path d="M14 330h168v14H14z" fill="#b83a1d" />
    <path d="M600 78h144v262H600z" fill="#4c74e2" />
    <path d="M610 88h124v242H610z" fill="#cbd9ff" />
    <path d="M610 200h30v130h-30zM680 170h30v160h-30z" fill="#8facf8" />
    <path d="M640 130h40v200h-40zM710 150h24v180h-24z" fill="#5e85ee" />
    <path d="M648 144h8v10h-8zM664 144h8v10h-8zM648 166h8v10h-8zM664 166h8v10h-8zM648 188h8v10h-8zM664 188h8v10h-8zM718 164h8v10h-8zM718 186h8v10h-8z" fill="#dce6ff" />
    <path d="M588 340h168v12H588z" fill="#12307f" />
    <path d="M354 0h60a30 14 0 0 1-60 0zM381 0h6v84h-6z" fill="#1b1f3b" />
    <path d="M384 80c-44 0-70 30-74 66h74z" fill="#b83a1d" />
    <path d="M384 80c44 0 70 30 74 66h-74z" fill="#12307f" />
    <path d="M366 146h36a18 12 0 0 1-36 0z" fill="#ffe9b8" />
    <g transform="translate(4 140)">
      <TwoPeople />
    </g>
  </svg>
);
