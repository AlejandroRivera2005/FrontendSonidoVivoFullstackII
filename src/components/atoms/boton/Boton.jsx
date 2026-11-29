export function Boton(props) {
  const variant = props.variant || "primary";
  const claseBase = variant === "custom" ? "" : `btn btn-${variant}`;
  const clases = [claseBase, props.className].filter(Boolean).join(" ");

  return (
    <button
      type={props.type || "button"}
      className={clases}
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props["aria-label"]}
    >
      {props.texto}
      {props.label}
      {props.children}
    </button>
  );
}

export default Boton;