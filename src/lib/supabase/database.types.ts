
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"detail": NonNullable<Json>,"entity_id": string,"entity_type": string,"id": string,"summary": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"entity_id": string,"entity_type": string,"id"?: string,"summary": string,"workspace_id": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"entity_id"?: string,"entity_type"?: string,"id"?: string,"summary"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_log_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"assets": {
                  Row: {
                    "collection": Database["public"]['Enums']["asset_collection"],"content_item_id": string | null,"created_at": string,"created_by": string | null,"description": string | null,"external_url": string | null,"id": string,"kind": Database["public"]['Enums']["asset_kind"],"mime_type": string | null,"name": string,"portfolio_item_id": string | null,"product_id": string | null,"size_bytes": number | null,"storage_path": string | null,"tags": (string)[],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collection"?: Database["public"]['Enums']["asset_collection"],"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"external_url"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["asset_kind"],"mime_type"?: string | null,"name": string,"portfolio_item_id"?: string | null,"product_id"?: string | null,"size_bytes"?: number | null,"storage_path"?: string | null,"tags"?: (string)[],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "collection"?: Database["public"]['Enums']["asset_collection"],"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"external_url"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["asset_kind"],"mime_type"?: string | null,"name"?: string,"portfolio_item_id"?: string | null,"product_id"?: string | null,"size_bytes"?: number | null,"storage_path"?: string | null,"tags"?: (string)[],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assets_content_item_id_workspace_id_fkey"
      columns: ["content_item_id","workspace_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "assets_portfolio_item_id_workspace_id_fkey"
      columns: ["portfolio_item_id","workspace_id"]
isOneToOne: false
      referencedRelation: "portfolio_items"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "assets_product_id_workspace_id_fkey"
      columns: ["product_id","workspace_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "assets_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"brand_settings": {
                  Row: {
                    "brand_name": string | null,"brand_name_alt": string | null,"colors": NonNullable<Json>,"created_at": string,"guidelines": string | null,"id": string,"notes": string | null,"reference_links": NonNullable<Json>,"tagline": string | null,"typography": NonNullable<Json>,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "brand_name"?: string | null,"brand_name_alt"?: string | null,"colors"?: NonNullable<Json>,"created_at"?: string,"guidelines"?: string | null,"id"?: string,"notes"?: string | null,"reference_links"?: NonNullable<Json>,"tagline"?: string | null,"typography"?: NonNullable<Json>,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "brand_name"?: string | null,"brand_name_alt"?: string | null,"colors"?: NonNullable<Json>,"created_at"?: string,"guidelines"?: string | null,"id"?: string,"notes"?: string | null,"reference_links"?: NonNullable<Json>,"tagline"?: string | null,"typography"?: NonNullable<Json>,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "brand_settings_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"calendar_events": {
                  Row: {
                    "all_day": boolean,"content_item_id": string | null,"created_at": string,"created_by": string | null,"description": string | null,"ends_at": string | null,"event_type": Database["public"]['Enums']["event_type"],"id": string,"location": string | null,"production_order_id": string | null,"starts_at": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "all_day"?: boolean,"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"ends_at"?: string | null,"event_type"?: Database["public"]['Enums']["event_type"],"id"?: string,"location"?: string | null,"production_order_id"?: string | null,"starts_at": string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "all_day"?: boolean,"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"ends_at"?: string | null,"event_type"?: Database["public"]['Enums']["event_type"],"id"?: string,"location"?: string | null,"production_order_id"?: string | null,"starts_at"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_events_content_item_id_workspace_id_fkey"
      columns: ["content_item_id","workspace_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "calendar_events_production_order_id_workspace_id_fkey"
      columns: ["production_order_id","workspace_id"]
isOneToOne: false
      referencedRelation: "production_orders"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "calendar_events_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"client_deals": {
                  Row: {
                    "amount": number | null,"amount_paid": number,"brief": string | null,"contact": string | null,"created_at": string,"created_by": string | null,"currency": string,"deadline": string | null,"deal_type": Database["public"]['Enums']["deal_type"],"gift_details": string | null,"id": string,"name": string,"notes": string | null,"photos_count": number,"platforms": (Database["public"]['Enums']["content_platform"])[],"shoot_date": string | null,"status": Database["public"]['Enums']["deal_status"],"stories_count": number,"title": string | null,"updated_at": string,"videos_count": number,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"amount_paid"?: number,"brief"?: string | null,"contact"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"deadline"?: string | null,"deal_type"?: Database["public"]['Enums']["deal_type"],"gift_details"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"photos_count"?: number,"platforms"?: (Database["public"]['Enums']["content_platform"])[],"shoot_date"?: string | null,"status"?: Database["public"]['Enums']["deal_status"],"stories_count"?: number,"title"?: string | null,"updated_at"?: string,"videos_count"?: number,"workspace_id": string
                  }
                  Update: {
                    "amount"?: number | null,"amount_paid"?: number,"brief"?: string | null,"contact"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"deadline"?: string | null,"deal_type"?: Database["public"]['Enums']["deal_type"],"gift_details"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"photos_count"?: number,"platforms"?: (Database["public"]['Enums']["content_platform"])[],"shoot_date"?: string | null,"status"?: Database["public"]['Enums']["deal_status"],"stories_count"?: number,"title"?: string | null,"updated_at"?: string,"videos_count"?: number,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_deals_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"content_analytics": {
                  Row: {
                    "comments": number,"content_item_id": string,"created_at": string,"engagement_rate": number | null,"id": string,"likes": number,"notes": string | null,"platform": Database["public"]['Enums']["content_platform"],"reach": number,"recorded_on": string,"saves": number,"shares": number,"updated_at": string,"views": number,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comments"?: number,"content_item_id": string,"created_at"?: string,"engagement_rate"?: number | null,"id"?: string,"likes"?: number,"notes"?: string | null,"platform": Database["public"]['Enums']["content_platform"],"reach"?: number,"recorded_on"?: string,"saves"?: number,"shares"?: number,"updated_at"?: string,"views"?: number,"workspace_id": string
                  }
                  Update: {
                    "comments"?: number,"content_item_id"?: string,"created_at"?: string,"engagement_rate"?: number | null,"id"?: string,"likes"?: number,"notes"?: string | null,"platform"?: Database["public"]['Enums']["content_platform"],"reach"?: number,"recorded_on"?: string,"saves"?: number,"shares"?: number,"updated_at"?: string,"views"?: number,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_analytics_content_item_id_workspace_id_fkey"
      columns: ["content_item_id","workspace_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "content_analytics_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"content_items": {
                  Row: {
                    "board_position": number,"content_type": Database["public"]['Enums']["content_type"],"created_at": string,"created_by": string | null,"delivered_at": string | null,"delivery_status": Database["public"]['Enums']["delivery_status"],"description": string | null,"editing_deadline": string | null,"equipment": (string)[],"filming_date": string | null,"final_video_url": string | null,"hook": string | null,"id": string,"location": string | null,"notes": string | null,"objective": string | null,"platforms": (Database["public"]['Enums']["content_platform"])[],"prep_checklist": NonNullable<Json>,"priority": Database["public"]['Enums']["priority_level"],"publish_date": string | null,"published_at": string | null,"reference_links": (string)[],"script": string | null,"shot_list": string | null,"status": Database["public"]['Enums']["content_status"],"target_audience": string | null,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_position"?: number,"content_type"?: Database["public"]['Enums']["content_type"],"created_at"?: string,"created_by"?: string | null,"delivered_at"?: string | null,"delivery_status"?: Database["public"]['Enums']["delivery_status"],"description"?: string | null,"editing_deadline"?: string | null,"equipment"?: (string)[],"filming_date"?: string | null,"final_video_url"?: string | null,"hook"?: string | null,"id"?: string,"location"?: string | null,"notes"?: string | null,"objective"?: string | null,"platforms"?: (Database["public"]['Enums']["content_platform"])[],"prep_checklist"?: NonNullable<Json>,"priority"?: Database["public"]['Enums']["priority_level"],"publish_date"?: string | null,"published_at"?: string | null,"reference_links"?: (string)[],"script"?: string | null,"shot_list"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"target_audience"?: string | null,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "board_position"?: number,"content_type"?: Database["public"]['Enums']["content_type"],"created_at"?: string,"created_by"?: string | null,"delivered_at"?: string | null,"delivery_status"?: Database["public"]['Enums']["delivery_status"],"description"?: string | null,"editing_deadline"?: string | null,"equipment"?: (string)[],"filming_date"?: string | null,"final_video_url"?: string | null,"hook"?: string | null,"id"?: string,"location"?: string | null,"notes"?: string | null,"objective"?: string | null,"platforms"?: (Database["public"]['Enums']["content_platform"])[],"prep_checklist"?: NonNullable<Json>,"priority"?: Database["public"]['Enums']["priority_level"],"publish_date"?: string | null,"published_at"?: string | null,"reference_links"?: (string)[],"script"?: string | null,"shot_list"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"target_audience"?: string | null,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "content_items_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"campaign_id": string | null,"category": string,"created_at": string,"created_by": string | null,"currency": string,"id": string,"notes": string | null,"occurred_on": string,"payment_method": Database["public"]['Enums']["payment_method"],"product_id": string | null,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"campaign_id"?: string | null,"category"?: string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"id"?: string,"notes"?: string | null,"occurred_on"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"product_id"?: string | null,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "amount"?: number,"campaign_id"?: string | null,"category"?: string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"id"?: string,"notes"?: string | null,"occurred_on"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"product_id"?: string | null,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_campaign_id_workspace_id_fkey"
      columns: ["campaign_id","workspace_id"]
isOneToOne: false
      referencedRelation: "marketing_campaigns"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "expenses_product_id_workspace_id_fkey"
      columns: ["product_id","workspace_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "expenses_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"income": {
                  Row: {
                    "amount": number,"campaign_id": string | null,"category": string,"created_at": string,"created_by": string | null,"currency": string,"id": string,"notes": string | null,"occurred_on": string,"payment_method": Database["public"]['Enums']["payment_method"],"product_id": string | null,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"campaign_id"?: string | null,"category"?: string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"id"?: string,"notes"?: string | null,"occurred_on"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"product_id"?: string | null,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "amount"?: number,"campaign_id"?: string | null,"category"?: string,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"id"?: string,"notes"?: string | null,"occurred_on"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"product_id"?: string | null,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "income_campaign_id_workspace_id_fkey"
      columns: ["campaign_id","workspace_id"]
isOneToOne: false
      referencedRelation: "marketing_campaigns"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "income_product_id_workspace_id_fkey"
      columns: ["product_id","workspace_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "income_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"marketing_campaigns": {
                  Row: {
                    "budget": number | null,"created_at": string,"created_by": string | null,"currency": string,"end_date": string | null,"id": string,"name": string,"notes": string | null,"objective": string | null,"platforms": (Database["public"]['Enums']["content_platform"])[],"results": string | null,"start_date": string | null,"status": Database["public"]['Enums']["campaign_status"],"target_audience": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"end_date"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"objective"?: string | null,"platforms"?: (Database["public"]['Enums']["content_platform"])[],"results"?: string | null,"start_date"?: string | null,"status"?: Database["public"]['Enums']["campaign_status"],"target_audience"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "budget"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"end_date"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"objective"?: string | null,"platforms"?: (Database["public"]['Enums']["content_platform"])[],"results"?: string | null,"start_date"?: string | null,"status"?: Database["public"]['Enums']["campaign_status"],"target_audience"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "marketing_campaigns_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"kind": string,"pushed_at": string | null,"read_at": string | null,"ref_key": string,"title": string,"url": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"pushed_at"?: string | null,"read_at"?: string | null,"ref_key": string,"title": string,"url"?: string | null,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"pushed_at"?: string | null,"read_at"?: string | null,"ref_key"?: string,"title"?: string,"url"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"portfolio_items": {
                  Row: {
                    "category": Database["public"]['Enums']["portfolio_category"],"client_name": string | null,"created_at": string,"created_by": string | null,"description": string | null,"external_links": (string)[],"id": string,"is_featured": boolean,"shoot_date": string | null,"tags": (string)[],"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["portfolio_category"],"client_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"external_links"?: (string)[],"id"?: string,"is_featured"?: boolean,"shoot_date"?: string | null,"tags"?: (string)[],"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["portfolio_category"],"client_name"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"external_links"?: (string)[],"id"?: string,"is_featured"?: boolean,"shoot_date"?: string | null,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "portfolio_items_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"production_orders": {
                  Row: {
                    "actual_delivery": string | null,"created_at": string,"created_by": string | null,"currency": string,"expected_delivery": string | null,"id": string,"material": string | null,"notes": string | null,"product_id": string | null,"production_cost": number | null,"quantity": number,"start_date": string | null,"status": Database["public"]['Enums']["production_status"],"supplier_contact": string | null,"supplier_name": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actual_delivery"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"expected_delivery"?: string | null,"id"?: string,"material"?: string | null,"notes"?: string | null,"product_id"?: string | null,"production_cost"?: number | null,"quantity": number,"start_date"?: string | null,"status"?: Database["public"]['Enums']["production_status"],"supplier_contact"?: string | null,"supplier_name"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "actual_delivery"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"expected_delivery"?: string | null,"id"?: string,"material"?: string | null,"notes"?: string | null,"product_id"?: string | null,"production_cost"?: number | null,"quantity"?: number,"start_date"?: string | null,"status"?: Database["public"]['Enums']["production_status"],"supplier_contact"?: string | null,"supplier_name"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "production_orders_product_id_workspace_id_fkey"
      columns: ["product_id","workspace_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "production_orders_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "category": string | null,"colors": NonNullable<Json>,"cost_price": number | null,"created_at": string,"created_by": string | null,"currency": string,"description": string | null,"id": string,"launch_date": string | null,"name": string,"notes": string | null,"selling_price": number | null,"sizes": (string)[],"sku": string | null,"status": Database["public"]['Enums']["product_status"],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"colors"?: NonNullable<Json>,"cost_price"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"description"?: string | null,"id"?: string,"launch_date"?: string | null,"name": string,"notes"?: string | null,"selling_price"?: number | null,"sizes"?: (string)[],"sku"?: string | null,"status"?: Database["public"]['Enums']["product_status"],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "category"?: string | null,"colors"?: NonNullable<Json>,"cost_price"?: number | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"description"?: string | null,"id"?: string,"launch_date"?: string | null,"name"?: string,"notes"?: string | null,"selling_price"?: number | null,"sizes"?: (string)[],"sku"?: string | null,"status"?: Database["public"]['Enums']["product_status"],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"default_currency": string,"display_title": string | null,"full_name": string | null,"id": string,"timezone": string,"ui_labels": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"default_currency"?: string,"display_title"?: string | null,"full_name"?: string | null,"id": string,"timezone"?: string,"ui_labels"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"default_currency"?: string,"display_title"?: string | null,"full_name"?: string | null,"id"?: string,"timezone"?: string,"ui_labels"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"scripts": {
                  Row: {
                    "content_item_id": string | null,"created_at": string,"created_by": string | null,"editing_notes": string | null,"ending_cta": string | null,"hook": string | null,"id": string,"introduction": string | null,"main_content": string | null,"references": string | null,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"editing_notes"?: string | null,"ending_cta"?: string | null,"hook"?: string | null,"id"?: string,"introduction"?: string | null,"main_content"?: string | null,"references"?: string | null,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"editing_notes"?: string | null,"ending_cta"?: string | null,"hook"?: string | null,"id"?: string,"introduction"?: string | null,"main_content"?: string | null,"references"?: string | null,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scripts_content_item_id_workspace_id_fkey"
      columns: ["content_item_id","workspace_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "scripts_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "completed_at": string | null,"content_item_id": string | null,"created_at": string,"created_by": string | null,"description": string | null,"due_date": string | null,"id": string,"priority": Database["public"]['Enums']["priority_level"],"start_date": string | null,"status": Database["public"]['Enums']["task_status"],"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"priority"?: Database["public"]['Enums']["priority_level"],"start_date"?: string | null,"status"?: Database["public"]['Enums']["task_status"],"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"content_item_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"priority"?: Database["public"]['Enums']["priority_level"],"start_date"?: string | null,"status"?: Database["public"]['Enums']["task_status"],"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_content_item_id_workspace_id_fkey"
      columns: ["content_item_id","workspace_id"]
isOneToOne: false
      referencedRelation: "content_items"
      referencedColumns: ["id","workspace_id"]
    },{
      foreignKeyName: "tasks_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["workspace_role"],"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["workspace_role"],"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["workspace_role"],"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"currency": string,"description": string | null,"id": string,"kind": Database["public"]['Enums']["workspace_kind"],"name": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"description"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["workspace_kind"],"name": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"description"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["workspace_kind"],"name"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "bootstrap_user":
{ Args: { "uid": string,"uname": string }; Returns: undefined
                           },
"can_read_workspace":
{ Args: { "ws": string }; Returns: boolean
                           },
"can_write_workspace":
{ Args: { "ws": string }; Returns: boolean
                           },
"dispatch_push":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"drop_push_subscription":
{ Args: { "p_endpoint": string,"p_secret": string }; Returns: undefined
                           },
"generate_notifications":
{ Args: { "p_user"?: string }; Returns: number
                           },
"refresh_my_notifications":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"storage_workspace_id":
{ Args: { "object_name": string }; Returns: string
                           }
          }
          Enums: {
            "asset_collection": "general"|"logo"|"visual_reference"|"product_image"|"portfolio","asset_kind": "image"|"video"|"pdf"|"document"|"link","campaign_status": "planned"|"active"|"paused"|"completed"|"cancelled","content_platform": "instagram"|"tiktok"|"youtube"|"facebook"|"snapchat"|"x"|"linkedin"|"website"|"other","content_status": "idea"|"script"|"pre_production"|"filming"|"editing"|"review"|"approved"|"published","content_type": "reel"|"tiktok"|"youtube_short"|"youtube_video"|"photo"|"carousel"|"story"|"advertisement","deal_status": "new"|"confirmed"|"in_progress"|"delivered"|"completed"|"cancelled","deal_type": "paid"|"gift"|"paid_and_gift"|"free","delivery_status": "not_started"|"in_progress"|"delivered","event_type": "filming"|"editing_deadline"|"publishing"|"production"|"meeting"|"general_task","payment_method": "cash"|"bank_transfer"|"card"|"instapay"|"mobile_wallet"|"cash_on_delivery"|"other","portfolio_category": "fashion"|"lifestyle"|"commercial"|"ugc"|"product_modeling"|"personal_photography","priority_level": "low"|"medium"|"high"|"urgent","product_status": "draft"|"in_development"|"upcoming"|"active"|"discontinued","production_status": "planning"|"in_progress"|"delayed"|"completed"|"cancelled","task_status": "todo"|"in_progress"|"blocked"|"done","workspace_kind": "personal_brand"|"qatfa","workspace_role": "owner"|"editor"|"viewer"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "asset_collection": ["general", "logo", "visual_reference", "product_image", "portfolio"],"asset_kind": ["image", "video", "pdf", "document", "link"],"campaign_status": ["planned", "active", "paused", "completed", "cancelled"],"content_platform": ["instagram", "tiktok", "youtube", "facebook", "snapchat", "x", "linkedin", "website", "other"],"content_status": ["idea", "script", "pre_production", "filming", "editing", "review", "approved", "published"],"content_type": ["reel", "tiktok", "youtube_short", "youtube_video", "photo", "carousel", "story", "advertisement"],"deal_status": ["new", "confirmed", "in_progress", "delivered", "completed", "cancelled"],"deal_type": ["paid", "gift", "paid_and_gift", "free"],"delivery_status": ["not_started", "in_progress", "delivered"],"event_type": ["filming", "editing_deadline", "publishing", "production", "meeting", "general_task"],"payment_method": ["cash", "bank_transfer", "card", "instapay", "mobile_wallet", "cash_on_delivery", "other"],"portfolio_category": ["fashion", "lifestyle", "commercial", "ugc", "product_modeling", "personal_photography"],"priority_level": ["low", "medium", "high", "urgent"],"product_status": ["draft", "in_development", "upcoming", "active", "discontinued"],"production_status": ["planning", "in_progress", "delayed", "completed", "cancelled"],"task_status": ["todo", "in_progress", "blocked", "done"],"workspace_kind": ["personal_brand", "qatfa"],"workspace_role": ["owner", "editor", "viewer"]
          }
        }
} as const
