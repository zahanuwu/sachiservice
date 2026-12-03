export default function SachiAppIcon({ size }: { size: number }) {
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        background: "#FFF6F9",
      }}
    >
      <div
        style={{
          display: "flex",
          width: size * 0.88,
          height: size * 0.88,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: size * 0.24,
          background: "linear-gradient(145deg, #FBCFE8 0%, #EC4899 100%)",
          boxShadow: `0 ${size * 0.035}px ${size * 0.08}px rgba(190, 24, 93, 0.2)`,
        }}
      >
        <svg
          width={size * 0.64}
          height={size * 0.64}
          viewBox="0 0 320 320"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M92 124C73 83 75 29 99 24C122 20 139 77 145 109M228 124C247 83 245 29 221 24C198 20 181 77 175 109"
            fill="#FFF6F9"
            stroke="#BE185D"
            strokeWidth="9"
            strokeLinejoin="round"
          />
          <ellipse cx="160" cy="174" rx="93" ry="83" fill="#FFF6F9" />
          <circle cx="128" cy="166" r="7" fill="#831843" />
          <circle cx="192" cy="166" r="7" fill="#831843" />
          <path
            d="M153 181C157 176 163 176 167 181C167 188 160 193 160 193C160 193 153 188 153 181Z"
            fill="#F472B6"
          />
          <path
            d="M160 193C154 203 145 205 138 200M160 193C166 203 175 205 182 200"
            stroke="#BE185D"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M249 57L259 79L283 82L265 98L270 122L249 110L228 122L233 98L215 82L239 79L249 57Z"
            fill="#FFF6F9"
          />
          <circle cx="85" cy="231" r="8" fill="#F9A8D4" />
          <circle cx="235" cy="231" r="8" fill="#F9A8D4" />
        </svg>
      </div>
    </div>
  );
}
