import Head from "next/head";
import Bouncer from "../components/Bouncer";
import logo from "../public/images/logo.png";

export default function Home() {
  return (
    <div className="hp-root">
      <Head>
        <title>Hamburger.pizza</title>
        <meta name="description" content="Hamburger AND pizza?!" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#000000" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" href="/images/icon-16x16.png" />
        {/* 
        █▄█ ▄▀▄ █▄ ▄█ ██▄ █ █ █▀▄ ▄▀  ██▀ █▀▄ █▀▄ █ ▀█▀ ▀█▀ ▄▀▄ 
        █ █ █▀█ █ ▀ █ █▄█ ▀▄█ █▀▄ ▀▄█ █▄▄ █▀▄ █▀  █ █▄▄ █▄▄ █▀█ 
        and isn't that fun and nice for everyone
         */}
      </Head>
      <h1 className="hp-sr-only">Hamburger.pizza</h1>
      <Bouncer src={logo.src} />
    </div>
  );
}
