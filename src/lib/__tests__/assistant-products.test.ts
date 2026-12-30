import { beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { useOrgSessionStore } from "@/stores/org-session-store";
import { useProjectsStore } from "@/stores/projects-store";
import { handleProduct, type ProductTicket } from "../assistant-products";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(), convertFileSrc: vi.fn() }));
const receipt = (args: ProductTicket["request"], extra: Partial<ProductTicket> = {}) =>
  handleProduct({ id: "request", generation: 7, request: args, ...extra });
const shared = { team: true, project: { id: "p", name: "周报" } };
const snapshot = {
  id: "p", name: "周报", goal: "进展", revision: 3, role: "admin", ownerId: "owner",
  members: [{userId: "me", displayName: "小林", status: "active", role: "admin"}], decisions: [], assets: [],
  tasks: [{id:"t", title:"月报", status:"review", revision:2, delivery:{id:"d", title:"报告.pptx", version:3, status:"accepted"}}],
};
let current = structuredClone(snapshot);
const calls = () => vi.mocked(invoke).mock.calls.map(([command, args]) => [command, (args as {action?:string})?.action]);
beforeEach(() => {
  vi.clearAllMocks();
  useOrgSessionStore.setState({session: {loggedIn: true, accountGeneration: 7, accountId: "demo"}});
  useProjectsStore.setState({ projects: [], persisting:false, persistError:null });
  current = structuredClone(snapshot);
  vi.mocked(invoke).mockImplementation(async (cmd, args) => {
    if (cmd === "org_project_request") {
      const body = args as {action:string};
      if (body.action === "snapshot") return structuredClone(current);
      if (body.action === "publishDelivery") {
        current.tasks[0].delivery.status = "published";
        return {id:"t"};
      }
      throw new Error(body.action);
    }
    if (cmd === "assistant_product_authorize" || cmd === "projects_save") return;
    throw new Error(String(cmd));
  });
});

it("团队发布绑定已验收文件、版本、目标、权限与确认号，回读发布结果", async () => {
  const input = {operation:"publishDelivery", projectId:"p", target:"t", resourceId:"d"} as const;
  const { preview } = await receipt(input, shared);
  expect(preview?.detail).toMatch(/报告.pptx.*V3/);
  expect(preview?.detail).toContain("全部项目成员");
  expect(calls()).not.toContainEqual(["org_project_request","publishDelivery"]);
  current.tasks[0].delivery.version++;
  await expect(receipt(input, { ...shared, approved: preview })).rejects.toThrow(/变化/);
  current.tasks[0].delivery.version--;
  current.role = "viewer";
  await expect(receipt(input, { ...shared, approved: preview })).rejects.toThrow();
  current.role = "admin";
  await expect(receipt(input, { ...shared, approved: preview, generation: 9 })).rejects.toThrow();
  expect(calls()).not.toContainEqual(["org_project_request","publishDelivery"]);
  const applied = await receipt(input, { ...shared, approved: preview });
  expect(applied.result).toMatchObject({status:"published", id:"d"});
  expect(calls()).toContainEqual(["assistant_product_authorize",undefined]);
  expect(calls().filter(([, name]) => name === "publishDelivery")).toHaveLength(1);
});

it("个人项目写入仅在授权后使用真实项目存储，并防止 stale ID 与目录注入", async () => {
  const args = {operation:"createProject", name:"私人计划"} as const;
  const {preview} = await receipt(args);
  expect(useProjectsStore.getState().projects).toHaveLength(0);
  const {result} = await receipt(args, {approved:preview});
  expect(result).toMatchObject({name:"私人计划", id:expect.any(String)});
  const item = useProjectsStore.getState().projects[0];
  const rename = {operation:"renameProject", projectId:item.id, name:"新项目"} as const;
  const old = await receipt(rename, {project:item});
  useProjectsStore.setState({projects:[{...item,name:"有人已改动"}]});
  await expect(receipt(rename,{project:item, approved:old.preview})).rejects.toThrow();
  await expect(receipt({operation:"invoke", name:"agent_delete_session"} as never)).rejects.toThrow();
});
