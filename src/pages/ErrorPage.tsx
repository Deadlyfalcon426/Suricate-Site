interface ErrorPageProps {
    status: number;
    message: string;
}

export function ErrorPage({ status, message }: ErrorPageProps) {
  return (
    <main>
      <p className="eyebrow">ERROR {status}</p>
      <h1>Something went wrong.</h1>
      <p>{message}</p>
      <p>
        <a href="/index.html">Back to the homepage</a>
      </p>
    </main>
  );
}

