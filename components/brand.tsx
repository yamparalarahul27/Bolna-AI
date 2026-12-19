export function Brand() {
  return (
    <>
      <svg
        viewBox="0 0 34 34"
        width="24"
        height="24"
        aria-hidden="true"
        fill="none"
        stroke="#0073ff"
        strokeWidth="3.8"
        strokeLinecap="round"
      >
        {[8, 18, 28, 21, 13, 5].map((h, i) => (
          <path
            key={i}
            d={"M" + (3 + 5.5 * i) + " " + (17 - h / 2) + "v" + h}
          />
        ))}
      </svg>
      Bolna <span>CRM</span>
    </>
  );
}
