import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    FaInbox,
    FaSearch,
    FaSyncAlt,
    FaTimes,
    FaUser,
    FaUserPlus,
    FaUsers,
} from 'react-icons/fa';
import API_URL from '../../utils/api';
import './ReporteSupervisor.css';
import './ListarUsuarios.css';

const ROLES = ['FUNCIONARIO', 'TECNICO', 'SUPERVISOR'];
const CAMPOS = ['nombre', 'apellido', 'cargo', 'telefono', 'area', 'ubicacionOficina', 'nombreRol'];
const FORM_CREAR_VACIO = { userLogin: '', telefono: '', password: '', nombreRol: 'FUNCIONARIO' };

const getRol = (u) => u.nombreRol ?? u.rol?.nombreRol ?? u.rol ?? '';

const formDesdeUsuario = (u) => ({
    nombre: u.nombre ?? '',
    apellido: u.apellido ?? '',
    cargo: u.cargo ?? '',
    telefono: u.telefono ?? '',
    area: u.area ?? '',
    ubicacionOficina: u.ubicacionOficina ?? '',
    nombreRol: getRol(u),
    password: '',
});

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const UsuariosSupervisor = () => {
    const [usuarios, setUsuarios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [query, setQuery] = useState('');
    const [queryDebounced, setQueryDebounced] = useState('');
    const [filtroRol, setFiltroRol] = useState('');
    const [pagina, setPagina] = useState(0);
    const [tamanoPagina, setTamanoPagina] = useState(10);
    const [totalUsuarios, setTotalUsuarios] = useState(0);
    const [totalPaginas, setTotalPaginas] = useState(0);

    // Edición
    const [seleccionadoId, setSeleccionadoId] = useState(null);
    const [form, setForm] = useState(null);
    const [guardando, setGuardando] = useState(false);
    const [errorGuardar, setErrorGuardar] = useState('');
    const [exito, setExito] = useState('');

    // Creación
    const [crearAbierto, setCrearAbierto] = useState(false);
    const [formCrear, setFormCrear] = useState(FORM_CREAR_VACIO);
    const [creando, setCreando] = useState(false);
    const [errorCrear, setErrorCrear] = useState('');

    const nombreInputRef = useRef(null);
    const loginInputRef = useRef(null);

    const cargar = useCallback(async (signal) => {
        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams({
                page: String(pagina),
                size: String(tamanoPagina),
            });
            if (queryDebounced) params.set('query', queryDebounced);
            if (filtroRol) params.set('rol', filtroRol);

            const response = await fetch(`${API_URL}/usuarios/page?${params}`, {
                headers: authHeaders(),
                signal,
            });
            if (!response.ok) {
                throw new Error(`No se pudieron cargar los usuarios (HTTP ${response.status}).`);
            }
            const data = await response.json();
            if (!Array.isArray(data.content) || typeof data.totalElements !== 'number' ||
                typeof data.totalPages !== 'number') {
                throw new Error('Formato de respuesta inesperado.');
            }
            if (!signal?.aborted) {
                setUsuarios(data.content);
                setTotalUsuarios(data.totalElements);
                setTotalPaginas(data.totalPages);
            }
        } catch (requestError) {
            if (signal?.aborted) return;
            setError(requestError.message);
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, [filtroRol, pagina, queryDebounced, tamanoPagina]);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setQueryDebounced(query.trim());
            setPagina(0);
        }, 300);
        return () => window.clearTimeout(timeout);
    }, [query]);

    useEffect(() => {
        const controller = new AbortController();
        cargar(controller.signal);
        return () => controller.abort();
    }, [cargar]);

    const seleccionado = useMemo(
        () => usuarios.find((u) => u.id === seleccionadoId) ?? null,
        [usuarios, seleccionadoId]
    );

    const cambios = useMemo(() => {
        if (!seleccionado || !form) return {};
        const original = formDesdeUsuario(seleccionado);
        const resultado = {};
        CAMPOS.forEach((campo) => {
            if (form[campo].trim() !== original[campo]) resultado[campo] = form[campo].trim();
        });
        if (form.password.trim()) resultado.password = form.password.trim();
        return resultado;
    }, [seleccionado, form]);

    const hayCambios = Object.keys(cambios).length > 0;

    const abrirPanel = (usuario) => {
        setSeleccionadoId(usuario.id);
        setForm(formDesdeUsuario(usuario));
        setErrorGuardar('');
        setExito('');
    };

    const cerrarPanel = useCallback(() => {
        if (hayCambios && !window.confirm('Tienes cambios sin guardar. ¿Deseas descartarlos?')) return;
        setSeleccionadoId(null);
        setForm(null);
    }, [hayCambios]);

    useEffect(() => {
        if (!seleccionado) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') cerrarPanel();
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [seleccionado, cerrarPanel]);

    useEffect(() => {
        if (seleccionadoId !== null) nombreInputRef.current?.focus();
    }, [seleccionadoId]);

    const cambiarCampo = (campo) => (event) => {
        setExito('');
        setForm((actual) => ({ ...actual, [campo]: event.target.value }));
    };

    const descartar = () => {
        setForm(formDesdeUsuario(seleccionado));
        setErrorGuardar('');
    };

    const guardar = async (event) => {
        event.preventDefault();
        if (!hayCambios) return;

        if ('nombre' in cambios && !cambios.nombre) {
            setErrorGuardar('El nombre no puede estar vacío.');
            return;
        }
        if ('apellido' in cambios && !cambios.apellido) {
            setErrorGuardar('El apellido no puede estar vacío.');
            return;
        }

        setGuardando(true);
        setErrorGuardar('');
        setExito('');
        try {
            const response = await fetch(`${API_URL}/usuarios/${seleccionado.id}`, {
                method: 'PATCH',
                headers: { ...authHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify(cambios),
            });
            const data = await response.json().catch(() => null);
            if (!response.ok) {
                throw new Error(data?.message || 'No se pudieron guardar los cambios.');
            }
            setUsuarios((actuales) =>
                actuales.map((u) => (u.id === seleccionado.id ? { ...u, ...data } : u))
            );
            setExito('Cambios guardados correctamente.');
            setSeleccionadoId(null);
            setForm(null);
        } catch (requestError) {
            setErrorGuardar(requestError.message);
        } finally {
            setGuardando(false);
        }
    };

    // ---------- Crear usuario ----------
    const abrirCrear = () => {
        setFormCrear(FORM_CREAR_VACIO);
        setErrorCrear('');
        setExito('');
        setCrearAbierto(true);
    };

    const cerrarCrear = useCallback(() => {
        if (!creando) setCrearAbierto(false);
    }, [creando]);

    useEffect(() => {
        if (!crearAbierto) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') cerrarCrear();
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        loginInputRef.current?.focus();
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [crearAbierto, cerrarCrear]);

    const cambiarCampoCrear = (campo) => (event) => {
        const valor = campo === 'telefono'
            ? event.target.value.replace(/\D/g, '').slice(0, 8)
            : event.target.value;
        setFormCrear((actual) => ({ ...actual, [campo]: valor }));
    };

    const crearUsuario = async (event) => {
        event.preventDefault();

        const userLogin = formCrear.userLogin.trim();
        const telefono = formCrear.telefono.trim();
        const password = formCrear.password.trim();
        const nombreRol = formCrear.nombreRol.trim();

        if (!userLogin) {
            setErrorCrear('El usuario es obligatorio.');
            return;
        }
        if (!nombreRol) {
            setErrorCrear('El rol es obligatorio.');
            return;
        }
        if (!/^\d{8}$/.test(telefono)) {
            setErrorCrear('El teléfono debe tener exactamente 8 dígitos numéricos.');
            return;
        }
        if (!password) {
            setErrorCrear('La contraseña es obligatoria.');
            return;
        }

        setCreando(true);
        setErrorCrear('');
        try {
            const body = { userLogin, password, nombreRol, telefono };

            const response = await fetch(`${API_URL}/usuarios`, {
                method: 'POST',
                headers: { ...authHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const data = await response.json().catch(() => null);
            if (!response.ok) {
                throw new Error(data?.message || 'No se pudo crear el usuario.');
            }

            setCrearAbierto(false);
            setExito('Usuario creado correctamente.');
            if (pagina === 0) cargar();
            else setPagina(0); // el cambio de página recarga la lista
        } catch (requestError) {
            setErrorCrear(requestError.message);
        } finally {
            setCreando(false);
        }
    };

    const sinDatos = !loading && !error && usuarios.length === 0;

    return (
        <main className="at-page report-page">
            <header className="at-header report-main-header">
                <span className="at-header-icon" aria-hidden="true"><FaUsers /></span>
                <div className="report-header-copy">
                    <h1>Usuarios</h1>
                    <p>Consulta y edita la información de los usuarios del sistema.</p>
                </div>
                <button
                    type="button"
                    className="at-refresh report-header-refresh"
                    onClick={abrirCrear}
                >
                    <FaUserPlus aria-hidden="true" />
                    <span>Crear usuario</span>
                </button>
            </header>

            <section className="report-tools" aria-label="Buscar y filtrar usuarios">
                <div className="at-toolbar report-toolbar">
                    <div className="at-search">
                        <FaSearch aria-hidden="true" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Buscar por nombre, usuario, cargo, área..."
                            aria-label="Buscar usuarios"
                        />
                        {query && (
                            <button
                                type="button"
                                className="at-search-clear"
                                onClick={() => setQuery('')}
                                aria-label="Borrar búsqueda"
                            >
                                <FaTimes aria-hidden="true" />
                            </button>
                        )}
                    </div>

                    <label className="report-filter">
                        <span>Rol</span>
                        <select
                            value={filtroRol}
                            onChange={(e) => {
                                setFiltroRol(e.target.value);
                                setPagina(0);
                            }}
                        >
                            <option value="">Todos</option>
                            {ROLES.map((rol) => <option key={rol} value={rol}>{rol}</option>)}
                        </select>
                    </label>
                </div>
            </section>

            {error && (
                <div className="at-error" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={() => cargar()}>
                        <FaSyncAlt aria-hidden="true" /> Reintentar
                    </button>
                </div>
            )}

            {exito && !seleccionado && (
                <div className="user-success" role="status">{exito}</div>
            )}

            {!error && (
                <section className="report-table-card users-table-card" aria-busy={loading}>
                    <div className="report-table-scroll">
                        <table className="report-table users-table">
                            <thead>
                                <tr>
                                    <th scope="col">Nombre</th>
                                    <th scope="col">Usuario</th>
                                    <th scope="col">Rol</th>
                                    <th scope="col">Cargo</th>
                                    <th scope="col">Área</th>
                                    <th scope="col">Teléfono</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && usuarios.length === 0 && Array.from({ length: 5 }, (_, i) => (
                                    <tr className="report-table-loading" key={`sk-${i}`} aria-hidden="true">
                                        <td colSpan={6}><span className="at-skeleton at-skeleton-line" /></td>
                                    </tr>
                                ))}

                                {usuarios.map((u) => (
                                    <tr
                                        key={u.id}
                                        className="report-table-row"
                                        tabIndex={0}
                                        onClick={() => abrirPanel(u)}
                                        onKeyDown={(event) => {
                                            if (event.target !== event.currentTarget) return;
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                abrirPanel(u);
                                            }
                                        }}
                                        aria-label={`Editar usuario ${u.nombre} ${u.apellido}`}
                                    >
                                        <td className="report-cell-id">
                                            <span className="report-cell-equipment">
                                                <FaUser aria-hidden="true" />
                                                <span
                                                    className="users-table-name"
                                                    title={`${u.nombre} ${u.apellido}`}
                                                >
                                                    {u.nombre} {u.apellido}
                                                </span>
                                            </span>
                                        </td>
                                        <td className="report-cell-muted">{u.userLogin}</td>
                                        <td><span className="user-role-badge">{getRol(u) || '-'}</span></td>
                                        <td className="report-cell-muted">{u.cargo || '-'}</td>
                                        <td className="report-cell-muted">{u.area || '-'}</td>
                                        <td className="report-cell-muted">{u.telefono || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {sinDatos && (
                        <div className="at-empty report-table-empty">
                            <FaInbox aria-hidden="true" />
                            <strong>No se encontraron usuarios</strong>
                            <span>Prueba con otro término o cambia el filtro de rol.</span>
                        </div>
                    )}

                    <div className="report-pagination">
                        <div className="report-pagination-info">
                            <p>
                                Mostrando <strong>{totalUsuarios === 0 ? 0 : pagina * tamanoPagina + 1}</strong>
                                {'–'}
                                <strong>{Math.min((pagina + 1) * tamanoPagina, totalUsuarios)}</strong>
                                {' de '}
                                <strong>{totalUsuarios}</strong> usuarios
                            </p>
                            <label>
                                Por página
                                <select
                                    value={tamanoPagina}
                                    onChange={(e) => {
                                        setTamanoPagina(Number(e.target.value));
                                        setPagina(0);
                                    }}
                                >
                                    {[10, 25, 50, 100].map((size) => (
                                        <option key={size} value={size}>{size}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                        <div className="users-pagination-actions">
                            <button
                                type="button"
                                onClick={() => setPagina((actual) => Math.max(0, actual - 1))}
                                disabled={loading || pagina === 0}
                            >
                                Anterior
                            </button>
                            <span>
                                Página {totalPaginas === 0 ? 0 : pagina + 1} de {totalPaginas}
                            </span>
                            <button
                                type="button"
                                onClick={() => setPagina((actual) => actual + 1)}
                                disabled={loading || pagina + 1 >= totalPaginas}
                            >
                                Siguiente
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {/* Panel de edición */}
            {seleccionado && form && (
                <div
                    className="report-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) cerrarPanel();
                    }}
                >
                    <form
                        className="report-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="user-modal-title"
                        onSubmit={guardar}
                    >
                        <header className="report-modal-header">
                            <div className="report-heading-main">
                                <span className="report-id">USUARIO #{seleccionado.id}</span>
                                <h3 id="user-modal-title">
                                    {seleccionado.nombre} {seleccionado.apellido}
                                </h3>
                                <p className="report-equipment">
                                    <FaUser aria-hidden="true" />
                                    <span>{seleccionado.userLogin}</span>
                                </p>
                            </div>
                            <div className="report-row-actions">
                                <button
                                    type="button"
                                    className="report-modal-close"
                                    onClick={cerrarPanel}
                                    aria-label="Cerrar panel"
                                >
                                    <FaTimes aria-hidden="true" />
                                </button>
                            </div>
                        </header>

                        <div className="report-modal-body">
                            {errorGuardar && (
                                <div className="at-error" role="alert"><span>{errorGuardar}</span></div>
                            )}
                            {exito && <div className="user-success" role="status">{exito}</div>}

                            <div className="user-form">
                                <label className="user-field">
                                    <span>Usuario (no editable)</span>
                                    <input value={seleccionado.userLogin} disabled />
                                </label>
                                <label className="user-field">
                                    <span>Rol</span>
                                    <select value={form.nombreRol} onChange={cambiarCampo('nombreRol')}>
                                        {ROLES.map((rol) => <option key={rol} value={rol}>{rol}</option>)}
                                    </select>
                                </label>
                                <label className="user-field">
                                    <span>Nombre</span>
                                    <input
                                        ref={nombreInputRef}
                                        value={form.nombre}
                                        onChange={cambiarCampo('nombre')}
                                    />
                                </label>
                                <label className="user-field">
                                    <span>Apellido</span>
                                    <input value={form.apellido} onChange={cambiarCampo('apellido')} />
                                </label>
                                <label className="user-field">
                                    <span>Cargo</span>
                                    <input value={form.cargo} onChange={cambiarCampo('cargo')} />
                                </label>
                                <label className="user-field">
                                    <span>Teléfono</span>
                                    <input value={form.telefono} onChange={cambiarCampo('telefono')} />
                                </label>
                                <label className="user-field">
                                    <span>Área</span>
                                    <input value={form.area} onChange={cambiarCampo('area')} />
                                </label>
                                <label className="user-field">
                                    <span>Ubicación de oficina</span>
                                    <input
                                        value={form.ubicacionOficina}
                                        onChange={cambiarCampo('ubicacionOficina')}
                                    />
                                </label>
                                <label className="user-field user-field-wide">
                                    <span>Nueva contraseña (opcional)</span>
                                    <input
                                        type="password"
                                        autoComplete="off"
                                        value={form.password}
                                        onChange={cambiarCampo('password')}
                                        placeholder="Déjalo vacío para no cambiarla"
                                    />
                                </label>
                            </div>

                            <div className="user-form-actions">
                                {hayCambios && (
                                    <span>
                                        {Object.keys(cambios).length} cambio(s) sin guardar
                                    </span>
                                )}
                                {hayCambios && (
                                    <button
                                        type="button"
                                        className="user-discard-button"
                                        onClick={descartar}
                                        disabled={guardando}
                                    >
                                        Descartar
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="user-save-button"
                                    disabled={!hayCambios || guardando}
                                >
                                    {guardando ? 'Guardando...' : 'Guardar cambios'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}

            {/* Modal de creación */}
            {crearAbierto && (
                <div
                    className="report-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) cerrarCrear();
                    }}
                >
                    <form
                        className="report-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="user-create-title"
                        onSubmit={crearUsuario}
                    >
                        <header className="report-modal-header">
                            <div className="report-heading-main">
                                <span className="report-id">NUEVO USUARIO</span>
                                <h3 id="user-create-title">Crear usuario</h3>
                            </div>
                            <div className="report-row-actions">
                                <button
                                    type="button"
                                    className="report-modal-close"
                                    onClick={cerrarCrear}
                                    aria-label="Cerrar panel"
                                >
                                    <FaTimes aria-hidden="true" />
                                </button>
                            </div>
                        </header>

                        <div className="report-modal-body">
                            {errorCrear && (
                                <div className="at-error" role="alert"><span>{errorCrear}</span></div>
                            )}

                            <div className="user-form">
                                <label className="user-field">
                                    <span>Username</span>
                                    <input
                                        ref={loginInputRef}
                                        value={formCrear.userLogin}
                                        onChange={cambiarCampoCrear('userLogin')}
                                        autoComplete="off"
                                        required
                                    />
                                </label>
                                <label className="user-field">
                                    <span>Rol</span>
                                    <select
                                        value={formCrear.nombreRol}
                                        onChange={cambiarCampoCrear('nombreRol')}
                                        required
                                    >
                                        {ROLES.map((rol) => <option key={rol} value={rol}>{rol}</option>)}
                                    </select>
                                </label>
                                <label className="user-field">
                                    <span>Teléfono</span>
                                    <input
                                        name="telefono"
                                        value={formCrear.telefono}
                                        onChange={cambiarCampoCrear('telefono')}
                                        autoComplete="off"
                                        type="tel"
                                        inputMode="numeric"
                                        pattern="[0-9]{8}"
                                        maxLength={8}
                                        title="Ingrese exactamente 8 dígitos numéricos."
                                        required
                                    />
                                </label>
                                <label className="user-field">
                                    <span>Contraseña</span>
                                    <input
                                        type="password"
                                        value={formCrear.password}
                                        onChange={cambiarCampoCrear('password')}
                                        autoComplete="new-password"
                                        required
                                    />
                                </label>
                            </div>

                            <div className="user-form-actions">
                                <button
                                    type="button"
                                    className="user-discard-button"
                                    onClick={cerrarCrear}
                                    disabled={creando}
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="user-save-button" disabled={creando}>
                                    {creando ? 'Creando...' : 'Crear usuario'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}
        </main>
    );
};

export default UsuariosSupervisor;