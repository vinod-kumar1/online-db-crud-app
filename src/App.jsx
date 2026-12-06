import './App.css'
import {useEffect, useState} from "react";

const CURRENCY = "USD";
const money = new Intl.NumberFormat(undefined, {style: "currency", currency: CURRENCY});

const COLUMNS = [{key: "product_id", label: "ID", align: "right"}, {
    key: "sku",
    label: "SKU",
    cell: (v) => <span className="font-mono text-xs">{v}</span>
}, {key: "name", label: "Name", cell: (v) => <span className="font-medium">{v}</span>}, {
    key: "category",
    label: "Category",
    cell: (v) => (<span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700">{v}</span>),
}, {key: "price", label: "Price", align: "right", cell: (v) => money.format(Number(v))}, {
    key: "stock_qty", label: "Stock", align: "right", cell: (v) => {
        const n = Number(v);
        const color = n === 0 ? "text-red-600" : n < 50 ? "text-amber-600" : "text-gray-800";
        return <span className={color}>{n}</span>;
    },
}, {
    key: "is_active",
    label: "Status",
    cell: (v) => v === "1" ? (
        <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">Active</span>) : (
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">Inactive</span>),
}, {
    key: "created_at",
    label: "Created",
    cell: (v) => new Date(v.replace(" ", "T")).toLocaleDateString()
}, {key: "updated_at", label: "Updated", cell: (v) => new Date(v.replace(" ", "T")).toLocaleDateString()},];
// Fields shown in the "Add" form.
// product_id, created_at and updated_at are left out because MySQL normally generates them.
const FIELDS = [{key: "sku", label: "SKU", type: "text", required: true}, {
    key: "name",
    label: "Name",
    type: "text",
    required: true
}, {key: "category", label: "Category", type: "text", required: true}, {
    key: "price",
    label: "Price",
    type: "number",
    step: "0.01",
    min: "0",
    required: true
}, {key: "stock_qty", label: "Stock quantity", type: "number", step: "1", min: "0", required: true}, {
    key: "is_active",
    label: "Active",
    type: "checkbox"
},];

const EMPTY_FORM = {
    sku: "ELEC-2001", name: "Laptop", category: "Electronics", price: "21.89", stock_qty: "2", is_active: true
};

function AddProductModal({url, onClose, onSaved}) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState(null);

    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const change = (f) => (e) => setForm((prev) => ({
        ...prev,
        [f.key]: f.type === "checkbox" ? e.target.checked : e.target.value
    }));

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError(null);
        try {
            let now = new Date();
            let date = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0")
            ].join("-");

            const res = await fetch(url, {
                method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({
                    ...form,
                    price: Number(form.price),
                    stock_qty: Number(form.stock_qty),
                    is_active: form.is_active ? 1 : 0,
                    created_at: date,
                    updated_at: date
                }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            onSaved();
        } catch (err) {
            setFormError(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (<div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={onClose}
    >
        <form
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl"
        >
            <h2 className="text-lg font-semibold text-gray-900">Add a product</h2>

            {FIELDS.map((f) => f.type === "checkbox" ? (
                <label key={f.key} className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                        type="checkbox"
                        checked={form[f.key]}
                        onChange={change(f)}
                        className="h-4 w-4 rounded border-gray-300"
                    />
                    {f.label}
                </label>) : (<label key={f.key} className="block text-sm font-medium text-gray-700">
                {f.label}
                <input
                    type={f.type}
                    step={f.step}
                    min={f.min}
                    required={f.required}
                    value={form[f.key]}
                    onChange={change(f)}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-normal focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
            </label>))}

            {formError && <p className="text-sm text-red-600">Could not save: {formError}</p>}

            <div className="flex justify-end gap-2 pt-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                    {saving ? "Saving..." : "Save"}
                </button>
            </div>
        </form>
    </div>);
}

export default function App({url = "https://java-first-project.onrender.com/products"}) {
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    const reload = () => setReloadKey((k) => k + 1);

    useEffect(() => {
        const controller = new AbortController();
        fetch(url, {signal: controller.signal})
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((d) => {
                setData(d);
                setError(null);
            })
            .catch((e) => e.name !== "AbortError" && setError(e.message));
        return () => controller.abort();
    }, [url, reloadKey]);

    const handleDelete = async (row) => {
        if (!window.confirm(`Delete "${row.name}"?`)) return;
        setActionError(null);
        try {
            const res = await fetch(`${url}?sku=${encodeURIComponent(row.sku)}`, {method: "DELETE"});
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            reload();
        } catch (e) {
            setActionError(`Delete failed: ${e.message}`);
        }
    };

    if (error) return <p className="p-4 text-red-600">Error: {error}</p>;
    if (!data) return <p className="p-4 text-gray-500">Loading...</p>;

    const rowCount = data[COLUMNS[0].key]?.length ?? 0;
    const rows = Array.from({length: rowCount}, (_, i) => Object.fromEntries(COLUMNS.map((c) => [c.key, data[c.key]?.[i]])));

    return (<div className="space-y-3 p-4">
        <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-900">Products</h1>
            <button
                onClick={() => setShowForm(true)}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
            >
                + Add a product
            </button>
        </div>

        {actionError && <p className="text-sm text-red-600">{actionError}</p>}

        <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                <tr>
                    <th className="w-10 px-2 py-3"></th>
                    {COLUMNS.map((c) => (<th
                        key={c.key}
                        className={`px-4 py-3 font-semibold uppercase tracking-wide text-gray-600 ${c.align === "right" ? "text-right" : "text-left"}`}
                    >
                        {c.label}
                    </th>))}
                </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                {rows.map((row) => (<tr key={row.product_id} className="hover:bg-gray-50">
                    <td className="px-2 py-2 text-center">
                        <button
                            onClick={() => handleDelete(row)}
                            title="Delete"
                            aria-label={`Delete ${row.name}`}
                            className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
                                 stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                                 strokeLinejoin="round" className="h-4 w-4">
                                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>
                            </svg>
                        </button>
                    </td>
                    {COLUMNS.map((c) => (<td
                        key={c.key}
                        className={`whitespace-nowrap px-4 py-2 text-gray-800 ${c.align === "right" ? "text-right tabular-nums" : "text-left"}`}
                    >
                        {row[c.key] == null ? (<span
                            className="text-gray-400">null</span>) : c.cell ? (c.cell(row[c.key])) : (row[c.key])}
                    </td>))}
                </tr>))}
                </tbody>
            </table>
        </div>

        {showForm && (<AddProductModal
            url={url}
            onClose={() => setShowForm(false)}
            onSaved={() => {
                setShowForm(false);
                reload();
            }}
        />)}
    </div>);
}