"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Cloud, LogOut, PackageCheck } from "lucide-react";
import { formatDateTime, formatIdr, ORDER_STATUS_CLASSES } from "@/lib/format";
import type { Order, PublicUser } from "@/lib/types";

interface AccountOrder extends Order {
  branchName: string;
}

export default function CustomerAccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadAccount() {
      try {
        const [meResponse, ordersResponse] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/account/orders", { cache: "no-store" }),
        ]);
        if (meResponse.status === 401 || ordersResponse.status === 401) {
          router.replace("/login/user");
          return;
        }
        if (meResponse.status === 403 || ordersResponse.status === 403) {
          router.replace("/login/admin");
          return;
        }
        if (!meResponse.ok || !ordersResponse.ok) {
          throw new Error("Gagal memuat data akun dan pesanan.");
        }
        const meData = (await meResponse.json()) as { user: PublicUser };
        const ordersData = (await ordersResponse.json()) as {
          orders: AccountOrder[];
        };
        if (active) {
          setUser(meData.user);
          setOrders(ordersData.orders);
        }
      } catch (caught) {
        if (active) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Gagal memuat data akun.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadAccount();
    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login/user");
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/shop" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Cloud className="h-5 w-5" />
            </span>
            <span className="font-bold text-slate-900">AuraTech Store</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke toko
        </Link>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-medium text-slate-500">Akun pelanggan</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {loading ? "Memuat akun..." : user?.fullName}
          </h1>
          {user && <p className="mt-1 text-sm text-slate-500">{user.email}</p>}
        </section>

        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Pesanan saya</h2>
              <p className="mt-1 text-sm text-slate-500">
                Riwayat checkout yang dibuat saat masuk dengan akun ini.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {orders.length} pesanan
            </span>
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          ) : loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Memuat riwayat pesanan...
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <PackageCheck className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 font-semibold text-slate-800">
                Belum ada pesanan
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Pesanan yang dibuat saat login akan tercatat di halaman ini.
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Belanja sekarang
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {order.orderNumber}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(order.createdAt)} · {order.branchName}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      {order.items.map((item) => `${item.productName} × ${item.quantity}`).join(", ")}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${ORDER_STATUS_CLASSES[order.status]}`}
                    >
                      {order.status}
                    </span>
                    <p className="mt-2 font-bold text-slate-900">
                      {formatIdr(order.totalAmount)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
