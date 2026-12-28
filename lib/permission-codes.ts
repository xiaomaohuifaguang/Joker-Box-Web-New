// 统一操作权限标识码表（ACTION 节点，严格对齐阶段 2 权限清单第 4 节）。
// ADMIN 端 58 个 + FRONT 端 8 个 = 66 个（/file/download 并入 /file-server 浏览权，无 file:object:download）。
// 前端零 superAdmin/admin 跳过特判，全部通过 useAccess().hasPerm 或 <PermissionGate> 消费。
export const PERM = {
  system: {
    user: {
      delete: "system:user:delete",
      reset: "system:user:reset",
      assign: "system:user:assign",
    },
    org: {
      add: "system:org:add",
      edit: "system:org:edit",
      delete: "system:org:delete",
    },
    role: {
      add: "system:role:add",
      save: "system:role:save",
      delete: "system:role:delete",
      destroy: "system:role:destroy",
    },
    permission: {
      add: "system:permission:add",
      save: "system:permission:save",
      sort: "system:permission:sort",
      toggle: "system:permission:toggle",
      delete: "system:permission:delete",
    },
    apipath: {
      edit: "system:apipath:edit",
      sync: "system:apipath:sync",
    },
  },
  process: {
    definition: {
      add: "process:definition:add",
      save: "process:definition:save",
      deploy: "process:definition:deploy",
      toggle: "process:definition:toggle",
      reset: "process:definition:reset",
      delete: "process:definition:delete",
    },
  },
  form: {
    design: {
      add: "form:design:add",
      edit: "form:design:edit",
      deploy: "form:design:deploy",
      toggle: "form:design:toggle",
      delete: "form:design:delete",
    },
    fieldtemplate: {
      add: "form:fieldtemplate:add",
      edit: "form:fieldtemplate:edit",
      delete: "form:fieldtemplate:delete",
    },
    grouptemplate: {
      add: "form:grouptemplate:add",
      edit: "form:grouptemplate:edit",
      delete: "form:grouptemplate:delete",
    },
  },
  website: {
    site: {
      add: "website:site:add",
      edit: "website:site:edit",
      delete: "website:site:delete",
    },
  },
  rapiddev: {
    code: {
      save: "rapiddev:code:save",
      download: "rapiddev:code:download",
    },
  },
  ai: {
    provider: {
      add: "ai:provider:add",
      edit: "ai:provider:edit",
      delete: "ai:provider:delete",
    },
    channel: {
      add: "ai:channel:add",
      edit: "ai:channel:edit",
      delete: "ai:channel:delete",
    },
    model: {
      add: "ai:model:add",
      edit: "ai:model:edit",
      delete: "ai:model:delete",
      toggle: "ai:model:toggle",
    },
    systemprompt: {
      add: "ai:systemprompt:add",
      edit: "ai:systemprompt:edit",
      delete: "ai:systemprompt:delete",
    },
  },
  codetable: {
    table: {
      add: "codetable:table:add",
      edit: "codetable:table:edit",
      delete: "codetable:table:delete",
    },
  },
  systemprompt: {
    notice: {
      add: "systemprompt:notice:add",
      edit: "systemprompt:notice:edit",
      delete: "systemprompt:notice:delete",
    },
  },
  file: {
    object: {
      upload: "file:object:upload",
      add: "file:object:add",
      edit: "file:object:edit",
      delete: "file:object:delete",
    },
  },
  gandashi: {
    post: {
      add: "gandashi:post:add",
      delete: "gandashi:post:delete",
    },
    comment: {
      add: "gandashi:comment:add",
      delete: "gandashi:comment:delete",
    },
  },
} as const;
