import { Home, Phone, Mail, Info } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="container mx-auto px-4 md:px-8 py-8 text-gray-200">
      {/* Breadcrumb & Header */}
      <div className="flex justify-between items-center border-b border-brand-gold/20 pb-4 mb-12">
        <h1 className="text-2xl font-serif text-brand-gold tracking-widest">CONTACT US</h1>
        <div className="text-[10px] uppercase tracking-wider text-gray-400">Home / Contact</div>
      </div>

      <div className="flex flex-col md:flex-row gap-8 mb-16">
        {/* Contact Form */}
        <div className="w-full md:w-3/5 border border-brand-gold/20 bg-brand-light p-8 md:p-12">
          <h2 className="text-xl font-serif text-brand-gold mb-8 tracking-widest">DO YOU HAVE ANY QUESTIONS?</h2>
          
          <form className="space-y-6">
            <div className="flex flex-col md:flex-row gap-6">
              <input 
                type="text" 
                placeholder="Name" 
                className="w-full md:w-1/2 border border-brand-gold/30 bg-brand-dark px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none"
              />
              <input 
                type="email" 
                placeholder="Email *" 
                required
                className="w-full md:w-1/2 border border-brand-gold/30 bg-brand-dark px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none"
              />
            </div>
            <input 
              type="tel" 
              placeholder="Phone number" 
              className="w-full border border-brand-gold/30 bg-brand-dark px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none"
            />
            <textarea 
              placeholder="Comment" 
              rows={5}
              className="w-full border border-brand-gold/30 bg-brand-dark px-4 py-3 text-sm focus:outline-none focus:border-brand-gold text-white placeholder-gray-500 rounded-none resize-none"
            ></textarea>
            <button 
              type="submit" 
              className="bg-brand-gold text-brand-dark px-10 py-3 text-xs font-bold uppercase tracking-widest hover:bg-brand-gold-light transition-colors"
            >
              SEND MESSAGE
            </button>
          </form>
        </div>

        {/* Contact Info */}
        <div className="w-full md:w-2/5 border border-brand-gold/20 bg-brand-darker p-8 md:p-12 relative overflow-hidden">
          {/* Decorative background element */}
          <div className="absolute -right-20 -bottom-20 opacity-10 pointer-events-none">
            <svg width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="#c5a059" strokeWidth="0.5"><path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" /></svg>
          </div>

          <h2 className="text-xl font-serif text-brand-gold mb-8 tracking-widest">GET IN TOUCH</h2>
          
          <div className="space-y-8 relative z-10">
            <div className="flex items-start gap-4">
              <div className="bg-brand-gold/10 p-3 rounded-full border border-brand-gold/20">
                <Home className="w-5 h-5 text-brand-gold flex-shrink-0" />
              </div>
              <div>
                <p className="font-bold text-xs uppercase tracking-wider mb-2 text-white">Address</p>
                <p className="text-sm text-gray-400 font-light leading-relaxed">
                  Naveen Lehengas<br />
                  Qila Chowk, Patiala<br />
                  Punjab, India
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="bg-brand-gold/10 p-3 rounded-full border border-brand-gold/20">
                <Phone className="w-5 h-5 text-brand-gold flex-shrink-0" />
              </div>
              <div>
                <p className="font-bold text-xs uppercase tracking-wider mb-2 text-white">Contact No.</p>
                <p className="text-sm text-gray-400 font-light">+91 80057 19979</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-brand-gold/10 p-3 rounded-full border border-brand-gold/20">
                <Mail className="w-5 h-5 text-brand-gold flex-shrink-0" />
              </div>
              <div>
                <p className="font-bold text-xs uppercase tracking-wider mb-2 text-white">Email</p>
                <p className="text-sm text-gray-400 font-light">info@naveenlehengas.com</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-brand-gold/10 p-3 rounded-full border border-brand-gold/20">
                <Info className="w-5 h-5 text-brand-gold flex-shrink-0" />
              </div>
              <div>
                <p className="font-bold text-xs uppercase tracking-wider mb-2 text-white">Store Hours</p>
                <p className="text-sm text-gray-400 font-light">Monday - Sunday<br/>11:00 AM - 9:00 PM</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Map Section */}
      <div className="w-full h-[400px] border border-brand-gold/20 bg-brand-light relative">
         <div className="absolute inset-0 flex items-center justify-center flex-col">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c5a059" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"></path><circle cx="12" cy="10" r="3"></circle>
            </svg>
            <p className="text-brand-gold uppercase tracking-widest text-xs">Interactive Map Area</p>
         </div>
      </div>
    </div>
  );
}
