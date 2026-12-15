export default function ErrorMsg({ error }) {
  return error ? (
    <p className="msg error" role="alert">
      {error}
    </p>
  ) : null;
}
