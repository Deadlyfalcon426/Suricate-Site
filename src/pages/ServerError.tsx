export function ServerError() {
  return (
    <main>
      <p className="eyebrow">ERROR 500</p>
      <h1>Something went wrong on our side.</h1>
      <p>We're sorry, we couldn't complete your request. Please try again in a little while.</p>
      <p>
        <a href="/index.html">Back to the homepage</a>
      </p>
    </main>
  );
}
