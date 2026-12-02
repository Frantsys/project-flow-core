import { describe, expect, it } from "vitest";
import {
  createDocumentAction,
  deleteAttachmentAction,
  deleteDocumentAction,
  uploadAttachmentAction,
  uploadFileDocumentAction,
} from "@/server/actions/document.actions";
import { createProjectAction, deleteProjectAction } from "@/server/actions/project.actions";
import { restoreTrashItemAction } from "@/server/actions/trash.actions";
import { getDocument, getWorkspaceDocuments } from "@/server/services/document.service";
import { attachmentsBucket } from "@/server/lib/gridfs";
import { GET } from "@/app/api/documents/[docId]/attachments/[attachmentId]/route";
import { actAs, createUser, createWorkspace, expectFail, expectOk } from "../../test/helpers";

const file = (name: string, body: BlobPart, type = "application/pdf") => new File([body], name, { type });
const filesCount = async () => (await (await attachmentsBucket()).find({}).toArray()).length;

async function setup() {
  const ana = await createUser("Ana");
  const ws = await createWorkspace(ana.id);
  actAs(ana.id);
  const project = expectOk(await createProjectAction({ workspaceId: ws.id, name: "Portal", key: "PT" }));
  return { ana, ws, project };
}

describe("arquivo como documento", () => {
  it("entra na árvore do projeto com o nome e o tipo, e abre com o arquivo à parte dos anexos", async () => {
    const { ana, ws, project } = await setup();
    const { id, title } = expectOk(
      await uploadFileDocumentAction({
        workspaceId: ws.id,
        projectId: project.id,
        file: file("contrato.pdf", "%PDF-1.4 contrato"),
      })
    );
    expect(title).toBe("contrato.pdf");

    const tree = await getWorkspaceDocuments(ws.slug, ana.id);
    expect(tree).toEqual([
      expect.objectContaining({
        id,
        title: "contrato.pdf",
        projectId: project.id,
        fileType: "application/pdf",
      }),
    ]);

    // um anexo comum no mesmo documento não se mistura com o arquivo dele
    expectOk(await uploadAttachmentAction({ documentId: id, file: file("nota.txt", "n", "text/plain") }));
    const doc = (await getDocument(ws.slug, id, ana.id))!;
    expect(doc.file).toMatchObject({ name: "contrato.pdf", contentType: "application/pdf" });
    expect(doc.attachments.map((a) => a.name)).toEqual(["nota.txt"]);

    const res = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ docId: id, attachmentId: doc.file!.id }),
    });
    expect(res.headers.get("Content-Disposition")).toMatch(/^inline/);
    expect(await res.text()).toBe("%PDF-1.4 contrato");
  });

  it("documento de texto continua sem arquivo", async () => {
    const { ana, ws } = await setup();
    const { id } = expectOk(await createDocumentAction({ workspaceId: ws.id, title: "Ata" }));
    const doc = (await getDocument(ws.slug, id, ana.id))!;
    expect(doc.file).toBeNull();
    expect(doc.fileType).toBeNull();
  });

  it("subarquivo herda o projeto do documento pai", async () => {
    const { ana, ws, project } = await setup();
    const { id: parentId } = expectOk(
      await createDocumentAction({ workspaceId: ws.id, projectId: project.id, title: "Pasta" })
    );
    const { id } = expectOk(
      await uploadFileDocumentAction({
        workspaceId: ws.id,
        parentId,
        file: file("planta.png", "png", "image/png"),
      })
    );
    const doc = (await getDocument(ws.slug, id, ana.id))!;
    expect(doc).toMatchObject({ parentId, projectId: project.id, fileType: "image/png" });
  });

  it("o arquivo principal não sai como anexo: só excluindo o documento", async () => {
    const { ana, ws } = await setup();
    const { id } = expectOk(await uploadFileDocumentAction({ workspaceId: ws.id, file: file("a.pdf", "a") }));
    const fileId = (await getDocument(ws.slug, id, ana.id))!.file!.id;
    expectFail(await deleteAttachmentAction({ documentId: id, attachmentId: fileId }), "exclua o documento");
    expect(await filesCount()).toBe(1);
  });

  it("vai para a lixeira e volta com o arquivo; excluir o projeto apaga o arquivo", async () => {
    const { ana, ws, project } = await setup();
    const { id } = expectOk(
      await uploadFileDocumentAction({ workspaceId: ws.id, projectId: project.id, file: file("a.pdf", "a") })
    );
    const { trashId } = expectOk(await deleteDocumentAction({ documentId: id }));
    expect(await getDocument(ws.slug, id, ana.id)).toBeNull();
    expectOk(await restoreTrashItemAction({ trashId }));
    expect((await getDocument(ws.slug, id, ana.id))?.file?.name).toBe("a.pdf");

    expectOk(await deleteProjectAction({ projectId: project.id }));
    expect(await filesCount()).toBe(0);
  });

  it("recusa projeto de outro workspace, arquivo vazio e quem não é membro", async () => {
    const { ana, ws } = await setup();
    const bia = await createUser("Bia");
    const other = await createWorkspace(bia.id);
    actAs(bia.id);
    const foreign = expectOk(await createProjectAction({ workspaceId: other.id, name: "Outro", key: "OU" }));

    expectFail(await uploadFileDocumentAction({ workspaceId: ws.id, file: file("a.pdf", "a") }), "");
    actAs(ana.id);
    expectFail(
      await uploadFileDocumentAction({ workspaceId: ws.id, projectId: foreign.id, file: file("a.pdf", "a") }),
      "Projeto não encontrado"
    );
    expectFail(
      await uploadFileDocumentAction({ workspaceId: ws.id, file: file("v.pdf", "") }),
      "Dados inválidos"
    );
    expect(await filesCount()).toBe(0);
  });
});
