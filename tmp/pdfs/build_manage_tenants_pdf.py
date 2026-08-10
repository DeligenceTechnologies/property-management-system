from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
)


OUTPUT_PATH = "output/pdf/manage-tenants-module-study-notes.pdf"


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.HexColor("#64748b"))
    canvas.drawString(0.7 * inch, 0.45 * inch, "Property Management System - Manage Tenants Study Notes")
    canvas.drawRightString(7.55 * inch, 0.45 * inch, f"Page {doc.page}")
    canvas.restoreState()


def make_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="TitleCustom",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=24,
            leading=30,
            textColor=colors.HexColor("#0f172a"),
            spaceAfter=14,
        )
    )
    styles.add(
        ParagraphStyle(
            name="HeadingCustom",
            parent=styles["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=colors.HexColor("#5b21b6"),
            spaceBefore=14,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="SubHeadingCustom",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=15,
            textColor=colors.HexColor("#0f766e"),
            spaceBefore=10,
            spaceAfter=5,
        )
    )
    styles.add(
        ParagraphStyle(
            name="BodyCustom",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.4,
            leading=13.5,
            textColor=colors.HexColor("#334155"),
            spaceAfter=6,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CodeCustom",
            parent=styles["BodyText"],
            fontName="Courier",
            fontSize=7.8,
            leading=10.5,
            textColor=colors.HexColor("#111827"),
            backColor=colors.HexColor("#f8fafc"),
            borderColor=colors.HexColor("#e2e8f0"),
            borderWidth=0.6,
            borderPadding=6,
            spaceAfter=7,
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableHeader",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=7.5,
            leading=9.5,
            textColor=colors.HexColor("#312e81"),
        )
    )
    styles.add(
        ParagraphStyle(
            name="TableCell",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=7.1,
            leading=9.2,
            textColor=colors.HexColor("#0f172a"),
        )
    )
    return styles


def p(text, styles, style="BodyCustom"):
    return Paragraph(text, styles[style])


def bullet(items, styles):
    story = []
    for item in items:
      story.append(p(f"- {item}", styles))
    return story


def code(text, styles):
    escaped = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    escaped = escaped.replace("\n", "<br/>")
    return Paragraph(escaped, styles["CodeCustom"])


def table(rows, widths, styles):
    wrapped_rows = []
    for row_index, row in enumerate(rows):
        wrapped_row = []
        for cell in row:
            style_name = "TableHeader" if row_index == 0 else "TableCell"
            wrapped_row.append(Paragraph(str(cell), styles[style_name]))
        wrapped_rows.append(wrapped_row)

    t = Table(wrapped_rows, colWidths=widths, repeatRows=1)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#ede9fe")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#312e81")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return t


def build():
    styles = make_styles()
    doc = SimpleDocTemplate(
        OUTPUT_PATH,
        pagesize=A4,
        rightMargin=0.65 * inch,
        leftMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )
    story = []

    story.append(p("Manage Tenants Module - Study Notes", styles, "TitleCustom"))
    story.append(p("Property Management System for Canada - React, Redux Toolkit, Supabase, Tailwind CSS", styles))
    story.append(p("This PDF explains the new manager tenant management work, tenant profile restrictions, selected-tenant document upload flow, and Supabase policies added in this phase.", styles))

    story.append(p("What Changed", styles, "HeadingCustom"))
    story.extend(
        bullet(
            [
                "Tenant profile editing was restricted. Tenants can now edit only phone, emergency contact, and total family members.",
                "A manager-only Manage Tenants sidebar link was added.",
                "A new manager tenant list page was created with filters and 10-row pagination.",
                "A dynamic tenant details page was created at /manager/tenants/:tenantId.",
                "Managers can edit selected tenant profile fields without editing tenant id, auth id, or role.",
                "Selected tenant documents now appear under the tenant details page.",
                "Manager upload modal now uses the selected tenant from the URL instead of asking for a tenant dropdown.",
                "Document metadata now supports document_date and visible_to_tenant.",
                "Supabase SQL now includes stricter profile and document RLS policies.",
                "The UI uses emerald, violet, amber, teal, slate, and red states instead of blue utility classes.",
            ],
            styles,
        )
    )

    story.append(p("Recommended File Study Order", styles, "HeadingCustom"))
    rows = [
        ["No.", "File", "Why to study it", "Practice task"],
        ["1", "src/routes/AppRoutes.jsx", "Learn how route paths connect URLs to pages.", "Add a temporary route, then remove it."],
        ["2", "src/components/layout/PortalLayout.jsx", "Learn how one header/sidebar is shared by many pages.", "Trace how role decides manager vs tenant links."],
        ["3", "src/pages/Manager/Tenants/ManageTenants.jsx", "Learn local state, filters, pagination, and manager redirects.", "Change page size from 10 to 5 and test pagination."],
        ["4", "src/components/tenants/TenantFilters.jsx", "Learn controlled filter inputs.", "Add a clear filters button."],
        ["5", "src/components/tenants/TenantTable.jsx and TenantRow.jsx", "Learn table mapping and dynamic links.", "Add a floor column to the table."],
        ["6", "src/pages/Manager/Tenants/TenantDetails.jsx", "Learn useParams and selected tenant loading.", "Log tenantId and confirm it matches the URL."],
        ["7", "src/components/tenants/TenantDetailsForm.jsx", "Learn controlled edit forms.", "Add validation for empty full name."],
        ["8", "src/components/tenants/TenantDocumentsSection.jsx", "Learn selected-tenant document actions.", "Follow upload, download, replace, visibility, and delete flow."],
        ["9", "src/components/tenants/ManagerDocumentUploadModal.jsx", "Learn modal backdrop, stopPropagation, date input, and checkbox boolean.", "Disable close button during upload and observe behavior."],
        ["10", "src/services/tenantService.js", "Learn keeping Supabase logic out of UI components.", "Add a filter and update the page to use it."],
        ["11", "src/services/documentService.js", "Learn Storage upload plus documents table metadata.", "Trace how storage_path is created and used for download."],
        ["12", "supabase/manage-tenants-module.sql", "Learn database columns, RLS policies, helper RPCs, and secure tenant update logic.", "Read each policy and write who can select, insert, update, or delete."],
    ]
    story.append(table(rows, [0.35 * inch, 1.65 * inch, 2.35 * inch, 1.9 * inch], styles))

    story.append(PageBreak())
    story.append(p("Tenant Profile Restriction", styles, "HeadingCustom"))
    story.append(p("Before this change, the tenant profile form sent property fields like building_id, floor, flat_number, full_name, and email in the tenant save payload. Now those fields are visible but disabled for tenants. The tenant save payload includes only phone, emergency_contact, and total_family_members.", styles))
    story.append(code("""const tenantUpdates = {
  phone: formValues.phone,
  emergency_contact: formValues.emergency_contact,
  total_family_members: formValues.total_family_members
    ? Number(formValues.total_family_members)
    : null,
}""", styles))
    story.append(p("The React UI restriction is useful, but database protection is more important. That is why the tenant profile save now uses the RPC update_own_tenant_profile. The RPC updates only the three tenant-owned fields.", styles))

    story.append(p("Why not only React validation?", styles, "SubHeadingCustom"))
    story.append(p("React runs in the browser. A user can bypass browser UI with developer tools or direct API calls. RLS and RPC logic run in Supabase, so they protect the data even when the UI is bypassed.", styles))

    story.append(p("Manager Tenant List", styles, "HeadingCustom"))
    story.append(p("The manager tenant list uses local React state, not Redux. Redux still stores only the logged-in user and profile. This keeps the tenant list page simple and avoids putting temporary filters and pagination into global state.", styles))
    story.extend(
        bullet(
            [
                "filters stores tenantName, buildingId, and flatNumber.",
                "page stores the current page number.",
                "getTenants reads one page from Supabase using range(from, to).",
                "TenantRow uses Link to open /manager/tenants/:tenantId.",
            ],
            styles,
        )
    )

    story.append(p("Dynamic Tenant Details Route", styles, "HeadingCustom"))
    story.append(p("The details page uses useParams to read tenantId from the URL. Example: if the URL is /manager/tenants/abc-123, then useParams returns tenantId as abc-123. That id is sent to getTenantById so the page loads one tenant profile.", styles))
    story.append(code("""const { tenantId } = useParams()
const { tenant, error } = await getTenantById(tenantId)""", styles))
    story.append(p("The manager update function also filters by role='tenant'. This means the update query will not update a manager row even if someone manually changes the URL id.", styles))

    story.append(PageBreak())
    story.append(p("Selected Tenant Documents", styles, "HeadingCustom"))
    story.append(p("The selected tenant documents section receives the loaded tenant object from TenantDetails. It then calls getDocumentsForSelectedTenant(tenant.id), so it shows only documents for the tenant currently open on screen.", styles))
    story.extend(
        bullet(
            [
                "Download uses Supabase Storage signed URLs.",
                "Delete removes the metadata row and then removes the storage file.",
                "Replace uploads a new file and points the row to the new storage_path.",
                "Visibility toggles visible_to_tenant between true and false.",
                "Upload uses tenant id, building, floor, and flat from the selected tenant profile.",
            ],
            styles,
        )
    )

    story.append(p("Selected Tenant Upload Modal", styles, "HeadingCustom"))
    story.append(p("The modal does not contain a tenant dropdown because the selected tenant comes from the current route. The manager fills document name, document type, document date, visibility, and file. The tenant id is automatic.", styles))
    story.append(code("""<div onClick={handleBackdropClick}>
  <div onClick={(event) => event.stopPropagation()}>
    Modal content
  </div>
</div>""", styles))
    story.append(p("The outer div is the backdrop. Clicking it closes the modal. The inner div stops the click from bubbling up, so clicking fields inside the modal does not close it.", styles))

    story.append(p("Date and Boolean Fields", styles, "SubHeadingCustom"))
    story.extend(
        bullet(
            [
                "document_date uses an input type='date' and saves a SQL date.",
                "visible_to_tenant uses a checkbox and saves a real boolean, true or false.",
                "Tenants see manager-uploaded documents only when visible_to_tenant is true.",
            ],
            styles,
        )
    )

    story.append(p("Supabase Database Changes", styles, "HeadingCustom"))
    rows = [
        ["Area", "Change", "Reason"],
        ["profiles", "email text", "Manager tenant details can show/edit a contact email copy."],
        ["documents", "document_date date", "Stores the document date separately from upload date."],
        ["documents", "visible_to_tenant boolean default true", "Controls whether tenants can see manager-uploaded documents."],
        ["profiles RLS", "Drop broad Users can update own profile", "Tenants should not update property fields directly."],
        ["profiles RPC", "update_own_tenant_profile", "Secure tenant self-update for only phone, emergency contact, family count."],
        ["documents RLS", "Tenant read checks visible_to_tenant", "Hidden manager documents stay hidden from tenant queries."],
        ["storage RLS", "Tenant read checks matching documents row", "A hidden file cannot be downloaded just because it is in the tenant folder."],
    ]
    story.append(table(rows, [1.15 * inch, 2.35 * inch, 2.8 * inch], styles))

    story.append(PageBreak())
    story.append(p("Service Layer Map", styles, "HeadingCustom"))
    rows = [
        ["Service function", "Used by", "Purpose"],
        ["getTenants", "ManageTenants.jsx", "Loads filtered and paginated tenant rows."],
        ["getTenantById", "TenantDetails.jsx", "Loads one tenant from the route id."],
        ["updateTenantByManager", "TenantDetails.jsx", "Updates selected tenant fields, only if role is tenant."],
        ["getDocumentsForSelectedTenant", "TenantDocumentsSection.jsx", "Loads all documents for one selected tenant."],
        ["uploadDocumentForSelectedTenant", "TenantDocumentsSection.jsx", "Uploads file plus metadata for the selected tenant."],
        ["changeDocumentVisibility", "TenantDocumentsSection.jsx", "Toggles tenant visibility for a document."],
        ["updateTenantOwnProfile", "ProfileForm.jsx via authSlice", "Lets tenants save only personal contact fields through RPC."],
    ]
    story.append(table(rows, [1.75 * inch, 1.8 * inch, 2.75 * inch], styles))

    story.append(p("How Files Connect", styles, "HeadingCustom"))
    story.extend(
        bullet(
            [
                "AppRoutes connects URLs to pages.",
                "PortalLayout gives manager and tenant pages the same header/sidebar.",
                "ManageTenants owns list state and calls tenantService.getTenants.",
                "TenantTable maps tenants into rows.",
                "TenantRow links to the dynamic tenant details URL.",
                "TenantDetails reads tenantId from the URL and loads the selected tenant.",
                "TenantDetailsForm receives values and callback props from TenantDetails.",
                "TenantDocumentsSection receives tenant/currentUser/currentProfile and calls documentService.",
                "ManagerDocumentUploadModal sends form values back to TenantDocumentsSection.",
                "Supabase SQL controls what each role is allowed to do.",
            ],
            styles,
        )
    )

    story.append(p("Important Learning Points", styles, "HeadingCustom"))
    story.extend(
        bullet(
            [
                "Use Redux for global logged-in user state, not every page's temporary table data.",
                "Use local state for filters, modal open/close state, selected files, and pagination.",
                "Use service files for Supabase code so components stay readable.",
                "Use dynamic routes when one page shape can show many different records.",
                "Always protect sensitive rules in Supabase RLS or secure RPCs, not only React.",
                "A database row stores metadata; Supabase Storage stores the actual file bytes.",
                "Storage policies must match table policies, otherwise hidden metadata can still expose files.",
            ],
            styles,
        )
    )

    story.append(p("Supabase Setup Checklist", styles, "HeadingCustom"))
    story.extend(
        bullet(
            [
                "Run profile-module.sql first if profile columns are missing.",
                "Run documents-module.sql if documents table and bucket are missing.",
                "Run manage-tenants-module.sql after those modules.",
                "Confirm profiles rows have correct role values: tenant or manager.",
                "For manager tenant details email, fill profiles.email if it is blank.",
                "Upload files through the app so storage_path matches the documents row.",
                "Test as manager and as tenant to confirm hidden documents do not appear for tenants.",
            ],
            styles,
        )
    )

    story.append(PageBreak())
    story.append(p("Common Errors and Fixes", styles, "HeadingCustom"))
    rows = [
        ["Error", "Likely reason", "Fix"],
        ["Profile not found", "profiles.id does not match auth.users.id or RLS blocks select.", "Create matching profile row and run policies."],
        ["Cannot coerce result to a single JSON object", "Query used single() but multiple rows matched.", "Use maybeSingle() only with unique id filters, or fix duplicate rows."],
        ["Object not found", "documents.storage_path does not match actual Storage object path.", "Upload through app or correct storage_path."],
        ["Tenant cannot see document", "visible_to_tenant is false or storage RLS blocks file.", "Set visible_to_tenant true and run storage policies."],
        ["Manager cannot update tenant", "Manager profile role is not manager or RLS policy missing.", "Check public.is_manager(auth.uid()) and run migration."],
        ["Function return type error", "Existing RPC had a different return shape.", "Drop the function first, then create it again."],
    ]
    story.append(table(rows, [1.55 * inch, 2.25 * inch, 2.5 * inch], styles))

    story.append(p("Practice Plan", styles, "HeadingCustom"))
    story.extend(
        bullet(
            [
                "Open the tenant list page and filter by tenant name.",
                "Click a tenant and confirm the URL contains that tenant id.",
                "Change building/floor/flat as manager and verify Supabase profiles updates.",
                "Login as that tenant and confirm property fields are disabled.",
                "Upload one visible document as manager and confirm tenant can see it.",
                "Change visibility to false and confirm tenant can no longer see it.",
                "Upload one document as tenant and confirm tenant can still see their own upload.",
            ],
            styles,
        )
    )

    story.append(p("Short Summary", styles, "HeadingCustom"))
    story.append(p("This phase added a manager tenant management module with list, filters, pagination, selected tenant details, and selected tenant documents. It also made tenant profile editing safer by moving tenant self-updates into a restricted Supabase RPC. The most important concept is separation of responsibility: React shows the UI, service files talk to Supabase, Redux stores logged-in user state, and Supabase RLS/RPC protects the data.", styles))

    doc.build(story, onFirstPage=footer, onLaterPages=footer)


if __name__ == "__main__":
    build()
