function Avatar({ name, online = false, big = false }) {
  return (
    <div className={`avatar ${big ? 'avatar-big' : ''}`} aria-hidden="true">
      {[...name][0].toUpperCase()}
      {online && <span className="avatar-dot"></span>}
    </div>
  )
}

export default Avatar
