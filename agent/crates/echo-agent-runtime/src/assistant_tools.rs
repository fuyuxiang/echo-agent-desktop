//! The host may narrow this set for a particular session. A registered
//! namespace alone does not authorize new integrations or nested tool names.
pub fn allowed(name: &str) -> bool {
    matches!(
        name,
        "echoagent-office__office_create"
            | "echoagent-office__office_revise_docx"
            | "echoagent-office__office_calculate"
            | "echoagent-office__office_check_invoice_amounts"
            | "echoagent-office__office_verify"
            | "echoagent-office__office_document_read"
            | "echoagent-office__office_document_update"
            | "echoagent-office__assistant_product"
            | "echoagent-office__assistant_preferences"
            | "echoagent-office__assistant_tasks"
            | "echoagent-office__assistant_task_action"
            | "echoagent-office__assistant_files"
            | "echoagent-office__assistant_file_action"
            | "echoagent-office__assistant_audio"
            | "echoagent-live-info__search_web"
            | "echoagent-live-info__weather_forecast"
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn similar_prefixes_are_not_registered_tools() {
        assert!(allowed("echoagent-office__office_create"));
        assert!(allowed("echoagent-live-info__search_web"));
        for tool in [
            "echoagent-office__assistant_task_action__extra",
            "echoagent-live-info__run_command",
            "echoagent-automation__list",
            "echoagent-office__assistant_files ",
            "echoagent-office__",
            "bash",
        ] {
            assert!(!allowed(tool), "{tool}");
        }
    }
}
