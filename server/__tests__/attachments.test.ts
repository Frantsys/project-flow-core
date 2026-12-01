import { describe, expect, it } from "vitest";
import {
  createDocumentAction,
  deleteAttachmentAction,
  deleteDocumentAction,
  uploadAttachmentAction,
} from "@/server/actions/document.actions";
import { restoreTrashItemAction } from "@/server/actions/trash.actions";
import { deleteWorkspaceAction } from "@/server/actions/workspace.actions";
import { getDocument } from "@/server/services/document.service";
import { openAttachment } from "@/server/services/attachment.service";
import { attachmentsBucket } from "@/server/lib/gridfs";
import { GET } from "@/app/api/documents/[docId]/attachments/[attachmentId]/route";
import { actAs, createUser, createWorkspace, expectFail, expectOk } from "../../test/helpers";

const file = (name: string, body: BlobPart, type = "text/plain") => new File([body], name, { type });

async function setup() {
  const ana = await createUser("Ana");
  const bia = await createUser("Bia");
  const ws = await createWorkspace(ana.id, [{ userId: bia.id, role: "MEMBER" }]);
  actAs(ana.id);
  const { id: documentId } = expectOk(await createDocumentAction({ workspaceId: ws.id, title: "Contrato" }));
  return { ana, bia, ws, documentId };
}

const filesCount = async () => (await (await attachmentsBucket()).find({}).toArray()).length;

describe("anexos de documentos", () => {
  it("envia, lista no documento e baixa o conteúdo pela rota", async () => {
    const { ana, ws, documentId } = await setup();
    const { id } = expectOk(
      await uploadAttachmentAction({
        documentId,
        file: file("proposta.pdf", "%PDF-1.4 teste", "application/pdf"),
      })
    );

    const doc = await getDocument(ws.slug, documentId, ana.id);
    expect(doc?.attachments).toEqual([
      expect.objectContaining({ id, name: "proposta.pdf", contentType: "application/pdf", size: 14 }),
    ]);

    const res = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ docId: documentId, attachmentId: id }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(await res.text()).toBe("%PDF-1.4 teste");
  });

  it("baixa como arquivo (nunca abre na página) o que não é imagem ou PDF", async () => {
    const { documentId } = await setup();
    const { id } = expectOk(
      await uploadAttachmentAction({
        documentId,
        file: file("x.html", "<script>alert(1)</script>", "text/html"),
      })
    );
    const res = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ docId: documentId, attachmentId: id }),
    });
    expect(res.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(res.headers.get("Content-Disposition")).toMatch(/^attachment;/);
  });

  it("recusa arquivo vazio ou acima de 4 MB", async () => {
    const { documentId } = await setup();
    expectFail(await uploadAttachmentAction({ documentId, file: file("vazio.txt", "") }), "Dados inválidos");
    const big = new Uint8Array(new ArrayBuffer(4 * 1024 * 1024 + 1));
    expectFail(
      await uploadAttachmentAction({ documentId, file: file("grande.bin", big) }),
      "Dados inválidos"
    );
    expect(await filesCount()).toBe(0);
  });

  it("quem não é membro não envia, não remove e não baixa", async () => {
    const { documentId } = await setup();
    const { id } = expectOk(await uploadAttachmentAction({ documentId, file: file("a.txt", "a") }));
    const outsider = await createUser("Caio");
    actAs(outsider.id);

    expectFail(await uploadAttachmentAction({ documentId, file: file("b.txt", "b") }), "");
    expectFail(await deleteAttachmentAction({ documentId, attachmentId: id }), "");
    expect(await openAttachment(outsider.id, documentId, id)).toBeNull();
    const res = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ docId: documentId, attachmentId: id }),
    });
    expect(res.status).toBe(404);
  });

  it("outro membro remove o anexo e ele some do banco", async () => {
    const { bia, documentId } = await setup();
    const { id } = expectOk(await uploadAttachmentAction({ documentId, file: file("a.txt", "a") }));
    actAs(bia.id);
    expectOk(await deleteAttachmentAction({ documentId, attachmentId: id }));
    expect(await filesCount()).toBe(0);
  });

  it("documento na lixeira e restaurado volta com os anexos", async () => {
    const { ana, ws, documentId } = await setup();
    expectOk(await uploadAttachmentAction({ documentId, file: file("a.txt", "a") }));
    const { trashId } = expectOk(await deleteDocumentAction({ documentId }));
    expect(await getDocument(ws.slug, documentId, ana.id)).toBeNull();

    expectOk(await restoreTrashItemAction({ trashId }));
    const doc = await getDocument(ws.slug, documentId, ana.id);
    expect(doc?.attachments).toHaveLength(1);
  });

  it("excluir o workspace apaga os anexos", async () => {
    const { ws, documentId } = await setup();
    expectOk(await uploadAttachmentAction({ documentId, file: file("a.txt", "a") }));
    expectOk(await deleteWorkspaceAction({ workspaceId: ws.id }));
    expect(await filesCount()).toBe(0);
  });
});
