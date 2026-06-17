"use client"

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  EMPLOYEES,
  EQUIPMENT,
  LEAVE_REQUESTS,
  MATERIALS,
  ORDERS,
  PAYROLL,
  PROCUREMENT,
  PRODUCTS,
  USERS,
} from "./mock-data"
import type {
  Equipment,
  EquipmentCondition,
  LeaveRequest,
  LeaveType,
  Material,
  ModuleKey,
  Order,
  OrderItem,
  PayrollRecord,
  ProcurementRequest,
  ProductionStatus,
  Role,
  User,
} from "./types"

const MODULE_ACCESS: Record<ModuleKey, Role[]> = {
  dashboard: ["owner"],
  pos: ["owner", "admin", "kasir"],
  production: ["owner", "admin", "baker", "decorator"],
  leave: ["owner", "admin", "kasir", "baker", "decorator"],
  payroll: ["owner"],
  materials: ["owner", "admin", "baker", "decorator"],
  equipment: ["owner", "admin", "baker", "decorator"],
}

export function canAccess(role: Role, module: ModuleKey) {
  return MODULE_ACCESS[module].includes(role)
}

export function modulesForRole(role: Role): ModuleKey[] {
  return (Object.keys(MODULE_ACCESS) as ModuleKey[]).filter((m) =>
    canAccess(role, m),
  )
}

let counter = 2000

interface StoreValue {
  user: User | null
  login: (role: Role) => void
  logout: () => void
  products: typeof PRODUCTS
  orders: Order[]
  createOrder: (
    o: Omit<Order, "id" | "orderStatus" | "productionStatus" | "createdBy">,
  ) => void
  verifyOrder: (id: string) => void
  cancelOrder: (id: string) => void
  setPaymentStatus: (id: string, status: Order["paymentStatus"]) => void
  setProductionStatus: (id: string, status: ProductionStatus) => void
  leaveRequests: LeaveRequest[]
  submitLeave: (
    r: Omit<LeaveRequest, "id" | "status" | "employeeId" | "employeeName" | "role">,
  ) => void
  decideLeave: (id: string, status: "approved" | "rejected", note?: string) => void
  employees: typeof EMPLOYEES
  payroll: PayrollRecord[]
  runPayroll: (month: string) => void
  decidePayroll: (id: string, status: PayrollRecord["status"]) => void
  materials: Material[]
  procurement: ProcurementRequest[]
  requestProcurement: (
    r: Omit<ProcurementRequest, "id" | "status" | "requestedBy" | "role" | "date">,
  ) => void
  decideProcurement: (id: string, status: "approved" | "rejected", note?: string) => void
  receiveProcurement: (id: string) => void
  equipment: Equipment[]
  setEquipmentCondition: (id: string, condition: EquipmentCondition) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [orders, setOrders] = useState<Order[]>(ORDERS)
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(LEAVE_REQUESTS)
  const [payroll, setPayroll] = useState<PayrollRecord[]>(PAYROLL)
  const [materials, setMaterials] = useState<Material[]>(MATERIALS)
  const [procurement, setProcurement] = useState<ProcurementRequest[]>(PROCUREMENT)
  const [equipment, setEquipment] = useState<Equipment[]>(EQUIPMENT)

  const value = useMemo<StoreValue>(() => {
    const id = (prefix: string) => `${prefix}-${++counter}`

    return {
      user,
      login: (role) => setUser(USERS[role]),
      logout: () => setUser(null),
      products: PRODUCTS,
      orders,
      createOrder: (o) =>
        setOrders((prev) => [
          {
            ...o,
            id: id("ORD"),
            orderStatus: "draft",
            productionStatus: "pending",
            createdBy: user?.name ?? "System",
          },
          ...prev,
        ]),
      verifyOrder: (oid) =>
        setOrders((prev) =>
          prev.map((o) =>
            o.id === oid
              ? {
                  ...o,
                  orderStatus: "verified",
                  paymentStatus:
                    o.paymentStatus === "pending" ? "verified" : o.paymentStatus,
                  productionStatus:
                    o.productionStatus === "pending" ? "in_progress" : o.productionStatus,
                }
              : o,
          ),
        ),
      cancelOrder: (oid) =>
        setOrders((prev) =>
          prev.map((o) => (o.id === oid ? { ...o, orderStatus: "cancelled" } : o)),
        ),
      setPaymentStatus: (oid, status) =>
        setOrders((prev) =>
          prev.map((o) => (o.id === oid ? { ...o, paymentStatus: status } : o)),
        ),
      setProductionStatus: (oid, status) =>
        setOrders((prev) =>
          prev.map((o) => (o.id === oid ? { ...o, productionStatus: status } : o)),
        ),
      leaveRequests,
      submitLeave: (r) =>
        setLeaveRequests((prev) => [
          {
            ...r,
            id: id("LV"),
            status: "pending",
            employeeId: user?.id ?? "unknown",
            employeeName: user?.name ?? "Unknown",
            role: user?.role ?? "kasir",
          },
          ...prev,
        ]),
      decideLeave: (lid, status, note) =>
        setLeaveRequests((prev) =>
          prev.map((r) => (r.id === lid ? { ...r, status, note } : r)),
        ),
      employees: EMPLOYEES,
      payroll,
      runPayroll: (month) =>
        setPayroll(() =>
          EMPLOYEES.map((e) => {
            const absenceDeduction = Math.round((e.basicSalary / 26) * e.absentDays)
            const leaveDeduction =
              e.leaveUsed > 12 ? (e.leaveUsed - 12) * 50000 : 0
            return {
              id: id("PR"),
              employeeId: e.id,
              employeeName: e.name,
              role: e.role,
              month,
              basicSalary: e.basicSalary,
              absenceDeduction,
              leaveDeduction,
              net: e.basicSalary - absenceDeduction - leaveDeduction,
              status: "draft" as const,
            }
          }),
        ),
      decidePayroll: (pid, status) =>
        setPayroll((prev) =>
          prev.map((p) => (p.id === pid ? { ...p, status } : p)),
        ),
      materials,
      procurement,
      requestProcurement: (r) =>
        setProcurement((prev) => [
          {
            ...r,
            id: id("PRC"),
            status: "pending",
            requestedBy: user?.name ?? "Unknown",
            role: user?.role ?? "kasir",
            date: new Date().toISOString().slice(0, 10),
          },
          ...prev,
        ]),
      decideProcurement: (pid, status, note) =>
        setProcurement((prev) =>
          prev.map((p) => (p.id === pid ? { ...p, status, note } : p)),
        ),
      receiveProcurement: (pid) =>
        setProcurement((prev) =>
          prev.map((p) => (p.id === pid ? { ...p, received: true } : p)),
        ),
      equipment,
      setEquipmentCondition: (eid, condition) =>
        setEquipment((prev) =>
          prev.map((e) =>
            e.id === eid
              ? {
                  ...e,
                  condition,
                  status: condition === "heavy" ? "broken" : e.status,
                }
              : e,
          ),
        ),
    }
  }, [user, orders, leaveRequests, payroll, materials, procurement, equipment])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used within StoreProvider")
  return ctx
}

export type { OrderItem }
