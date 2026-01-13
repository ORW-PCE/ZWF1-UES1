sap.ui.define([
    'sap/ui/base/Object',
    "zwf1/ues1/model/formatter",
	"sap/ui/model/json/JSONModel",
	"zwf1/ues1/controller/SelectSimpleODataDialog",
	"zwf1/ues1/controller/SelectTableODataDialog",
    "zwf1/ues1/model/FormModel"
], function (BaseObject, formatter, JSONModel, SelectSimpleODataDialog, SelectTableODataDialog, FormModel) {
    "use strict";
    return BaseObject.extend("zwf1.ues1.controller.CreateSupplierReqDialog", {
        formatter: formatter,

		_getDialog : function () {
			// create dialog lazily
			if (!this._oDialog) {
                // create dialog via fragment factory
                this._sPrefix = Date.now().toString(16); //create unique hex prefix
                this._oDialog = sap.ui.xmlfragment(this.oView.createId(this._sPrefix), "zwf1.ues1.view.CreateSupplierReqDialog", this);
			}
			return this._oDialog;
		},        

		open : async function (_oView, _oCallerController, oOrigData) {            
            this.oView = _oView;
            this.oCallerController = _oCallerController;                    
            this._dialogPromise = new $.Deferred();

			//var oViewModel = this.getModel("masterView");

            var oDialog = this._getDialog();
            
			// connect dialog to view (models, lifecycle)
            this.oView.addDependent(oDialog);           

            this.oViewCtx = this.oView.getBindingContext("Data");             
            let oDataModel = this.oView.getModel("Data");
            let oData = {
                    data: {
                        FormGuid: oDataModel.getProperty(this.oViewCtx.getPath()+"/FormGuid"),
                        Ktokk: "TUZ",
                        Ekorg: "0001",
                        Stcd2: null,
                        Stceg: null,
                        Name1: null,
                        Name2: null,
                        Street: null,                        
                        HouseNum1: null,
                        PostCode1: null,
                        City1: null,
                        Country: null,
                        Landx: null
                    },
                    maxDate: new Date()
                }

            let oModel = new JSONModel(oData);

            this.oView.setModel(oModel, "supplierReqModel");

            try {
                oDialog.open();
            } catch (oError) {
                this._dialogPromise.reject(oError);
            }
            
            return this._dialogPromise;        
        },
        
		onCloseDialog : function () {
			var oDialog = this._getDialog();
            oDialog.close();
			this.oView.removeDependent(oDialog);               
            this._dialogPromise.reject();
		},        

        getView : function() {
            return this.oView;
        },

        getCallerController : function() {
            return this.oCallerController;
        },

        getOwnerComponent : function() {
            return this.oCallerController.getOwnerComponent();
        },
		
        byId: function(sId) {
            return this.getView().byId( this._sPrefix + "--" +sId);
        },


		onInputValueHelpRequest: function(oEvent) {
			var oSource = oEvent.getSource();
			var oModel = this.getView().getModel("supplierReqModel");
            
            if (oSource.getId().indexOf("idInputLandx") !== -1) {
                if (!this._selectDialog) {				
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), "Stát", "LAND1");
                }
            }

			this._selectDialog
				.setMultiSelect(false)
				.select()
				.done(oSelection => {  
                    if (oSource.getId().indexOf("idInputLandx") !== -1) {
                        oModel.setProperty("/data/Landx", oSelection.Value);
                    }
				 })
				.always(() => {
					this._selectDialog.destroy();
					delete this._selectDialog;                    
				});             	
		},

		onInputValueChanged: function(oEvent) {
		},

		onInputValueSubmit: function(oEvent) {

		},

        onAcceptDialog: async function(oEvent) {
            let oModel = this.getView().getModel("supplierReqModel");
            let oData = oModel.getData();
            var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();

            try {
                let dataNew = await FormModel.createEntity("SupplierRequestSet", oData.data);

                sap.m.MessageBox.success(oBundle.getText("supplierReqCreatedSuccess"));

                var oDialog = this._getDialog();
                oDialog.close();
                this.oView.removeDependent(oDialog);     
    
                this._dialogPromise.resolve(oData.data);         
                
            } catch (oError) {

                var sDetail = $(oError.response.body).find('message').first().text();
                sap.m.MessageBox.error(sDetail);
            }

        }

    })
});
