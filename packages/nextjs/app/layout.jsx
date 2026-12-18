import "./style.css";
export const metadata = { title: "VoteChain • Студенческий совет" };
export default function Layout({ children }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
