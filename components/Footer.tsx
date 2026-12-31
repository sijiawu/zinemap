export default function Footer() {
  return (
    <footer className="bg-white border-t border-stone-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6 text-center flex flex-col items-center gap-3">
        <div className="text-stone-600 text-sm space-y-1">
          <p>© 2026 ZineMap, a community-maintained map of the global zine scene.</p>
          <p>
            For help and support, email{" "}
            <a href="mailto:support@zinemap.com" className="text-rose-500 hover:text-rose-600">
              support@zinemap.com
            </a>
            . Follow{" "}
            <a
              href="https://www.instagram.com/zinemap"
              target="_blank"
              rel="noopener noreferrer"
              className="text-rose-500 hover:text-rose-600"
            >
              @zinemap
            </a>{" "}
            for news and updates.
          </p>
        </div>
        <a
          href="https://ko-fi.com/cjwu"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-md border border-[#d8c2a3] bg-[#f8ecd8] px-3.5 py-1.5 text-sm font-semibold text-[#5b3a29] shadow-sm transition-colors hover:bg-[#f3e2c8]"
          aria-label="Support ZineMap on Ko-fi"
        >
          <img
            src="https://storage.ko-fi.com/cdn/cup-border.png"
            alt=""
            aria-hidden="true"
            className="h-3.5 w-auto object-contain"
            loading="lazy"
          />
          <span>Support ZineMap on Ko-fi</span>
        </a>
      </div>
    </footer>
  );
}
