import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-navy text-white border-t-4 border-bright-yellow pt-10 pb-24 md:pb-10">
      <div className="max-w-6xl mx-auto px-4 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Brand & Registered Office */}
          <div className="space-y-2.5 text-center md:text-left">
            <div className="font-heading font-extrabold text-xl text-bright-yellow tracking-wide">
              DHANASHREE ELECTROMEC INDUSTRIES
            </div>
            <p className="text-sm text-sky-blue/90">
              Connecting job seekers with the right employment opportunities.
            </p>
            <div className="pt-1 text-sm text-slate-200 flex items-start justify-center md:justify-start gap-2">
              <MapPin className="w-4 h-4 text-bright-yellow shrink-0 mt-1" />
              <div>
                <div className="font-bold text-white">Registered Office:</div>
                <div>Shop No. 01, Anandwadi, Chakur,</div>
                <div>Latur, Maharashtra – 413513, India.</div>
              </div>
            </div>
          </div>

          {/* Contact & Registration */}
          <div className="space-y-2.5 text-sm text-slate-200 flex flex-col items-center md:items-end text-center md:text-right">
            <a
              href="mailto:dattatrayabarewad19@gmail.com"
              className="inline-flex items-center gap-2 hover:text-bright-yellow transition-colors"
            >
              <Mail className="w-4 h-4 text-bright-yellow shrink-0" />
              <span>Email: dattatrayabarewad19@gmail.com</span>
            </a>
            <a
              href="tel:+917620260516"
              className="inline-flex items-center gap-2 hover:text-bright-yellow transition-colors"
            >
              <Phone className="w-4 h-4 text-bright-yellow shrink-0" />
              <span>Phone: +91 7620260516</span>
            </a>
            <div className="inline-flex items-center gap-2 text-amber-200 font-semibold">
              <ShieldCheck className="w-4 h-4 text-bright-yellow shrink-0" />
              <span>MSME Registration: UDYAM-MH-16-0138801</span>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-5 border-t border-white/15 flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
          <p className="text-xs text-sky-blue/85">
            © 2026 DHANASHREE ELECTROMEC INDUSTRIES. All Rights Reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-semibold">
            <Link to="/privacy" className="hover:text-bright-yellow transition-colors">
              Privacy Policy
            </Link>
            <span className="text-white/40">|</span>
            <Link to="/terms" className="hover:text-bright-yellow transition-colors">
              Terms &amp; Conditions
            </Link>
            <span className="text-white/40">|</span>
            <a href="/#contact" className="hover:text-bright-yellow transition-colors">
              Contact Us
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
