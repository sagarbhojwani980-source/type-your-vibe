export default function BrandLogo({ loading = false }) {
  return (
    <img
      alt=""
      width="56"
      height="52"
      className={'brand-logo' + (loading ? ' is-loading' : '')}
      src="/favicon.svg"
    />
  );
}
