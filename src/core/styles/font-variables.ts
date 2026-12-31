import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
});

const FONT_VARIABLES = `${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`;

export default FONT_VARIABLES;
