import './globals.css';
export const metadata={title:'Prowider leads'};
export default function Layout({children}){return <html lang="en"><body>
<nav><b>Prowider</b><a href="/request-service">Request a service</a><a href="/dashboard">Provider dashboard</a><a href="/test-tools">Test tools</a></nav>
<main>{children}</main></body></html>}
